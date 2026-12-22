// Ophel Atlas fork 1.3.12.6 | injected inside the upstream strict-mode closure.
// Keep site data in the existing adapter. Only mounted DOM nodes can supply live
// code or destructive actions. Never cache conversation text in GM storage here.
const forkRowsKey = "xaenchan.outlineRows.v1";
function forkReadRows(value) {
    const lines = (n, fallback) => Number.isInteger(n) && n >= 1 && n <= 6 ? n : fallback;
    return {user: lines(value?.user, 2), ai: lines(value?.ai, 1), code: lines(value?.code, 1)};
}
function forkUseRows() {
    const [rows, setRows] = r.useState(() => forkReadRows(GM_getValue(forkRowsKey)));
    r.useEffect(() => {
        const id = GM_addValueChangeListener(forkRowsKey, (_, old, value, remote) => {
            if (remote !== false) setRows(forkReadRows(value));
        });
        return () => GM_removeValueChangeListener(id);
    }, []);
    return [rows, (key, value) => {
        const next = forkReadRows({...rows, [key]: Number(value)});
        try { GM_setValue(forkRowsKey, next); }
        catch { Fd("Could not save outline line limits"); }
        setRows(next);
    }];
}
// The virtualizer and the CSS must use exactly the same line box and inset.
// Fixed slots avoid font measurement across hundreds of unmounted tree nodes.
function forkHeight(node, rows) {
    return node.xaFile || node.xaThinking ? 20 : 8 + 16 * (node.isUserQuery ? rows.user : node.xaCode ? rows.code : rows.ai);
}
function ForkLinePicker({rows, change}) {
    const el = r.createElement;
    return el("div", {className:"xa-lines", role:"group", "aria-label":"Outline lines"},
        ...["user","ai","code"].map(key => {
            const name = key === "user" ? "User" : key === "code" ? "Code" : "AI";
            return el("label", {key}, name, el("select", {
                value:rows[key], "aria-label":name + " lines per entry",
                onChange:event => change(key, event.target.value)
            }, ...[1,2,3,4,5,6].map(n => el("option", {key:n,value:n}, n))));
        }));
}
function ForkLinesButton({open, toggle}) {
    return r.createElement("button", {type:"button",className:"outline-toolbar-btn xa-lines-btn",
        "aria-label":"Lines per outline entry", "aria-expanded":open, title:"Lines per outline entry",
        onClick:toggle},r.createElement("svg",{width:16,height:16,viewBox:"0 0 16 16","aria-hidden":true},
            r.createElement("path",{d:"M1 3h8M1 8h8M1 13h8M13 2v12m-2-10 2-2 2 2m-4 8 2 2 2-2",
                fill:"none",stroke:"currentColor",strokeWidth:1.4,strokeLinecap:"round",strokeLinejoin:"round"})));
}
// Subscribe only while the outline footer is mounted. A bit mask is a stable
// snapshot even when the upstream manager mutates tree nodes in place.
function ForkExpand({manager}) {
    const listen = r.useCallback(fn => manager.subscribe(fn), [manager]);
    const snapshot = () => (manager.isAllExpanded ? 1 : 0) | (manager.bookmarkMode ? 2 : 0)
        | (manager.tree.length ? 0 : 4);
    const state = r.useSyncExternalStore(listen, snapshot);
    const title = he(state & 2 ? "bookmarkModeDisabled" : state & 4 ? "outlineEmpty" :
        state & 1 ? "outlineCollapseAll" : "outlineExpandAll");
    return r.createElement("button", {type:"button",className:"gh-interactive scroll-nav-btn xa-fold",
        disabled:Boolean(state & 6),title,"aria-label":title,onClick:() => {
            if (manager.bookmarkMode) return;
            manager.isAllExpanded ? manager.collapseAll() : manager.expandAll();
        }},r.createElement(state & 1 ? Vp : jp,{size:15}));
}

// ChatGPT places the raw source on a wrapper *outside* its highlighted pre.
// Studio renders syntax-highlighted spans inside pre > code. Retain whitespace.
function forkSource(block) {
    if (!block?.isConnected) return null;
    const raw = (block.closest("[data-chatgpt-copy-code]")||block.querySelector?.("[data-chatgpt-copy-code]"))?.getAttribute?.("data-chatgpt-copy-code");
    return raw || (block.querySelector("pre code") || block.querySelector("pre"))?.textContent || null;
}
// Count only mounted code on outline refresh. A per-block observer retained
// by the old count cache could outlive a virtualized turn; avoid that lifetime
// and use native string search without allocating an array of lines.
function forkCountLines(source) {
    if(!source)return 0;
    let count=source.endsWith("\n")?0:1;
    for(let i=source.indexOf("\n");i>=0;i=source.indexOf("\n",i+1))count++;
    return count;
}
function forkBlockLines(block) { return forkCountLines(forkSource(block)); }
function forkCodeLabel(language,index,count) {
    return language+" · "+index+(count?" · "+count+(count===1?" line":" lines"):"");
}
function forkPreview(block) {
    // Limit preview work for token-heavy code. The clipboard reads fresh source on click.
    const pre = block.querySelector("pre code,pre");
    if (pre) {
        const walk = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
        let sample = "", node;
        for (let i=0; i<48 && sample.length<150 && (node=walk.nextNode()); i++)
            sample += node.data.slice(0,150-sample.length);
        if (sample.trim()) return sample.trim().split(/\r?\n/,1)[0].slice(0,110);
    }
    return forkSource(block)?.slice(0,150).trim().split(/\r?\n/,1)[0].slice(0,110) || "";
}
function forkTurnMenu(turn) {
    if (location.hostname !== "aistudio.google.com" || !turn?.isConnected || !turn.id) return null;
    const triggers = turn.querySelectorAll('ms-chat-turn-options button[aria-haspopup="menu"]:not(:disabled):not([aria-disabled="true"])');
    if (triggers.length !== 1 || triggers[0].closest("ms-chat-turn") !== turn) return null;
    return triggers[0].closest('[hidden],[inert],[aria-disabled="true"]') ? null : triggers[0];
}
// AI Studio keeps stable turn shells while Angular removes their children. Use
// the existing adapter's scrollbar/API labels, plus a bounded in-memory cache
// of rows actually seen. Never keep detached elements or full code in this cache.
const forkStudioCache = {root:null, session:"", rows:new Map(), shells:new Map(), invalidApi:new Map(), removed:new Set()};
let forkStudioNavigation = 0;
const forkStudioFileSelector = "ms-file-chunk,ms-image-chunk";
const forkStudioThoughtSelector = "ms-thought-chunk,ms-agent-activity-steps";
const forkStudioSpecial = node => !!(node.xaCode || node.xaFile || node.xaThinking);
function forkStudioUser(turn) {
    return turn.matches(".user-turn") || !!turn.querySelector(".chat-turn-container.user,[data-turn-role='User']");
}
function forkStudioThinking(turn) {
    const thought=turn.matches(".thought-activity-host") || !!turn.querySelector(forkStudioThoughtSelector);
    if(!thought)return false;
    // A response can contain both an activity and normal answer markup.
    // The host class alone is insufficient to classify a mounted mixed turn.
    return !Array.from(turn.querySelectorAll("ms-text-chunk,ms-code-block,h1,h2,h3,h4,h5,h6")).some(el=>!el.closest(forkStudioThoughtSelector));
}
function forkStudioTextTurn(turn) {
    return forkStudioUser(turn) && (turn.matches(".text-chunk-host") ||
        !!turn.querySelector("ms-text-chunk,ms-prompt-chunk.text-chunk"));
}
function forkStudioFiles(turn) {
    return Array.from(turn.querySelectorAll(forkStudioFileSelector)).filter(el=>
        el.closest("ms-chat-turn")===turn && !el.closest(forkStudioThoughtSelector));
}
function forkStudioFilename(el,index) {
    const name=el.querySelector(".name")?.textContent?.trim() || el.getAttribute("data-file-name") ||
        el.getAttribute("filename");
    return (name || "File "+String(index+1).padStart(2,"0")).slice(0,200);
}
function forkStudioFileOnly(turn,el) {
    const files=forkStudioFiles(turn);
    return forkStudioUser(turn) && files.length===1 && files[0]===el && !turn.querySelector("ms-text-chunk,ms-prompt-chunk.text-chunk,textarea,[contenteditable=true]") &&
        turn.querySelectorAll("ms-prompt-chunk").length===1 && !!el.closest("ms-prompt-chunk");
}
function forkStudioDirectRemove(el,kind) {
    // Only a uniquely labeled control inside this attachment/thought. Generic
    // "Delete" could be a different action; it is deliberately not accepted.
    const re=kind==="file" ? /^(?:remove|delete) (?:this )?(?:file|attachment|image)$|^(?:datei|anhang|bild) (?:entfernen|löschen)$/i :
        /^(?:remove|delete) (?:this )?(?:thinking|thought|thinking activity)$|^(?:gedanken|denkprozess) (?:entfernen|löschen)$/i;
    const matches=Array.from(el.querySelectorAll("button[aria-label],button[title]")).filter(button=>
        !button.disabled && button.getAttribute("aria-disabled")!=="true" &&
        !button.closest("[hidden],[inert]") && re.test((button.getAttribute("aria-label")||button.title).trim()));
    return matches.length===1 ? matches[0] : null;
}
function forkStudioMounted(turn) {
    const content=turn.querySelector(".turn-content");
    // Actual Studio shells retain a spacer and toolbar even while empty.
    if(content && content.childElementCount===0)return false;
    return !!turn.querySelector("ms-prompt-chunk,ms-text-chunk,ms-code-block,ms-file-chunk,ms-image-chunk,ms-agent-activity-steps,ms-thought-chunk,h1,h2,h3,h4,h5,h6") ||
        !!content?.textContent?.trim();
}
function forkStudioShells(root) {
    const turns=Array.from(root.querySelectorAll("ms-chat-turn[id]"));
    const groups=new Map(), byId=new Map();
    let fallback=null;
    for(const turn of turns) {
        const exchange=turn.closest(".chat-turn-exchange");
        if(!exchange && (forkStudioUser(turn)||!fallback)) fallback=turn;
        const key=exchange||fallback;
        let group=groups.get(key);
        if(!group) groups.set(key,group={id:turn.id,turns:[],items:[],api:[]});
        group.turns.push(turn);
        byId.set(turn.id,{turn,group});
    }
    return {turns,groups,byId};
}
function forkStudioSession(root,adapter) {
    const key=location.pathname+"|"+(adapter.getSessionId?.()||"");
    if (forkStudioCache.root!==root || forkStudioCache.session!==key) {
        forkStudioCache.root=root;
        forkStudioCache.session=key;
        forkStudioCache.rows.clear();
        forkStudioCache.shells.clear();
        forkStudioCache.invalidApi.clear();forkStudioCache.removed.clear();
        forkStudioNavigation++;
    }
    return forkStudioCache.rows;
}
function forkStudioCodeBlocks(turn) {
    return Array.from(turn.querySelectorAll("ms-code-block")).filter(el=>
        !el.closest(forkStudioThoughtSelector) && !el.closest(".user-prompt-container"));
}
function forkStudioHeadingText(el) { return (el?.textContent||"").replace(/\s+/g," ").trim(); }
// The upstream adapter has already fetched this conversation when available.
// Reuse that data only; never initiate a new endpoint or privileged request.
const forkStudioApiPreviews = new WeakMap(), forkStudioApiQueries = new WeakMap();
// Index only bounded query prefixes once per API snapshot, not once per shell.
function forkStudioQueryPrefix(value) { return String(value||"").slice(0,1024).replace(/\s+/g," ").trim().slice(0,640); }
function forkStudioApiQuery(adapter,group,text) {
    const data=adapter.apiOutlineData;
    if(!data || data.sessionId!==adapter.getSessionId?.())return null;
    const normalized=forkStudioQueryPrefix(text);
    if(!normalized||normalized==="User prompt (not loaded)"||!Array.isArray(data.userQueries))return null;
    let index=forkStudioApiQueries.get(data);
    if(!index){
        index=new Map();
        for(const q of data.userQueries){
            const value=forkStudioQueryPrefix(q.text);
            const key=value.slice(0,32);
            let bucket=index.get(key);
            if(!bucket)index.set(key,bucket=[]);
            bucket.push({value,queryIndex:q.queryIndex});
        }
        forkStudioApiQueries.set(data,index);
    }
    const matches=(index.get(normalized.slice(0,32))||[]).filter(q=>q.value===normalized ||
        normalized.length>=32 && q.value.startsWith(normalized));
    if(matches.length===1)return {data,index:matches[0].queryIndex};
    // An ambiguous repeated prompt can still be resolved by a native mapped
    // API row if its text agrees with one candidate. Never trust a shifted
    // positional index after a deletion.
    const known=group.api.map(row=>Number(row.id?.match(/^aistudio-api:q(\d+):/)?.[1])).filter(Number.isInteger);
    return known.length && known.every(x=>x===known[0]) &&
        matches.some(q=>q.queryIndex===known[0])?{data,index:known[0]}:null;
}
function forkStudioApiCode(api) {
    let byQuery=forkStudioApiPreviews.get(api.data);
    if(!byQuery)forkStudioApiPreviews.set(api.data,byQuery=new Map());
    if(byQuery.has(api.index))return byQuery.get(api.index);
    const markdown=api.data.replyMarkdownByQueryIndex?.get(api.index);
    const rows=[];
    if(typeof markdown==="string") {
        // Bounded one-time pass per fetched snapshot. Match full fence lines;
        // preview text is never persisted, and copying always reads the DOM.
        const lines=markdown.slice(0,500000).split(/\r?\n/);
        let opening=null,sample="",count=0;
        for(const line of lines) {
            const fence=line.match(/^ {0,3}(`{3,}|~{3,})\s*([^\s`~]*)\s*$/);
            if(!opening) {
                if(fence){opening={marker:fence[1][0],length:fence[1].length,language:(fence[2]||"Code").slice(0,30)};sample="";count=0;}
                continue;
            }
            if(fence && fence[1][0]===opening.marker && fence[1].length>=opening.length && !fence[2]) {
                if(sample)rows.push({sample,language:opening.language,count});
                opening=null;
                if(rows.length>=64)break;
            } else {count++;if(!sample&&line.trim())sample=line.trim().slice(0,110);}
        }
    }
    byQuery.set(api.index,rows);
    return rows;
}
// Supplement the upstream observer only for structural additions/removals.
// An empty shell is not a deletion. Coalesce bursts without postponing a
// refresh forever during streaming; no polling or additional API requests.
let forkStudioWatch=null;
function forkWatchStudio(manager) {
    const root=document.querySelector("ms-chat-session");
    if(forkStudioWatch?.root===root&&forkStudioWatch.manager===manager)return;
    forkStudioWatch?.stop();
    if(!root)return;
    let timer=null,followUp=null;
    const refresh=()=>{
        if(manager.destroyed||!root.isConnected||forkStudioWatch?.manager!==manager)return;
        if(!document.hidden&&manager.settings.enabled!==false&&manager.activeSourceId==="conversation")manager.refresh(void 0,true);
    };
    const schedule=(action=false)=>{
        if(timer===null)timer=setTimeout(()=>{timer=null;refresh();},action?55:120);
        if(action){clearTimeout(followUp);followUp=setTimeout(refresh,420);}
    };
    const selector="ms-chat-turn,.chat-turn-exchange,ms-text-chunk,ms-code-block,ms-file-chunk,ms-image-chunk,ms-thought-chunk,ms-agent-activity-steps,h1,h2,h3,h4,h5,h6";
    const observer=new MutationObserver(records=>{
        for(const record of records)for(const nodes of [record.addedNodes,record.removedNodes])for(const node of nodes){
            if(node.nodeType!==1)continue;
            if(node.matches(selector)||node.firstElementChild&&node.querySelector(selector))return schedule();
        }
    });
    observer.observe(root,{childList:true,subtree:true});
    forkStudioWatch={manager,root,schedule:()=>schedule(true),stop(){
        observer.disconnect();clearTimeout(timer);clearTimeout(followUp);forkStudioWatch=null;
    }};
}
// Preserve upstream heading IDs if supplied. Recover actual response headings
// omitted by a partial adapter extraction, while excluding thoughts and
// script-rendered previews. Record all levels so changing depth cannot erase
// cached metadata for offscreen turns.
function forkStudioHeadings(turn,adapter) {
    return Array.from(turn.querySelectorAll("h1,h2,h3,h4,h5,h6")).filter(el=>
        !el.closest(forkStudioThoughtSelector) && !el.closest(".user-prompt-container,textarea,ms-code-block,[contenteditable=true]") &&
        !adapter?.isInRenderedMarkdownContainer?.(el) && forkStudioHeadingText(el));
}
function forkStudioHeadingRows(turn,adapter,items) {
    const mounted=forkStudioHeadings(turn,adapter), map=new Map(items.filter(x=>!x.isUserQuery&&x.element?.isConnected).map(x=>[x.element,x]));
    const occurrences=new Map();
    return mounted.map((element,index)=>{
        const level=Number(element.tagName.slice(1)),text=(element.textContent||"").trim();
        const key=element.tagName.toLowerCase()+"-"+text;
        const occurrence=occurrences.get(key)||0;occurrences.set(key,occurrence+1);
        const item=map.get(element)||{id:turn.id.replace(/^turn-/,"")+"::"+key+"::"+occurrence,level,text,element};
        return {...item,xaStudioTurn:turn.id,xaKind:"heading",xaOrdinal:index};
    });
}
// Consume one occurrence per observed entry when merging a partial reply.
// Duplicated titles or samples are independent occurrences, not a set.
function forkStudioMissing(rows,known,key) {
    const counts=new Map();
    for(const row of known){const k=key(row);counts.set(k,(counts.get(k)||0)+1);}
    return rows.filter(row=>{const k=key(row),n=counts.get(k)||0;if(!n)return true;counts.set(k,n-1);return false;});
}
function forkStudioOutline(items,adapter,showUserQueries,maxLevel) {
    const root=document.querySelector("ms-chat-session");
    if(!root) {
        forkStudioCache.root=null;forkStudioCache.rows.clear();forkStudioCache.shells.clear();forkStudioCache.invalidApi.clear();forkStudioCache.removed.clear();
        return items;
    }
    const cache=forkStudioSession(root,adapter), {groups,byId}=forkStudioShells(root);
    // When Angular replaces the session wholesale there may temporarily be no
    // shells; preserve the upstream list and wait for a meaningful snapshot.
    if(!byId.size)return items;
    const apiData=adapter.apiOutlineData;
    const apiRevision=apiData?.signature??apiData;
    const removed=forkStudioCache.removed;
    for(const [id,old] of forkStudioCache.shells)if(!byId.has(id)){
        removed.add(id);removed.add(id.replace(/^turn-/,""));
        // A removed model shell can invalidate part of an older API reply.
        if(old.model)forkStudioCache.invalidApi.set(old.group,apiRevision);
        cache.delete(id);
    }
    for(const id of byId.keys()){removed.delete(id);removed.delete(id.replace(/^turn-/,""));}
    while(removed.size>2048)removed.delete(removed.values().next().value);
    forkStudioCache.shells=new Map(Array.from(byId,([id,ref])=>[id,{group:ref.group.id,model:!forkStudioUser(ref.turn)&&!forkStudioThinking(ref.turn)}]));
    const groupIds=new Set(Array.from(groups.values(),g=>g.id));
    for(const [id,revision] of forkStudioCache.invalidApi)if(revision!==apiRevision||!groupIds.has(id))forkStudioCache.invalidApi.delete(id);
    const byTurn=new Map(), before=[], after=new Map();
    let activeGroup=null, lastGroup=null;
    for(const item of items) {
        const owner=item.element?.closest?.("ms-chat-turn");
        const nativeId=item.id?.match(/^aistudio-user:(.+)$/)?.[1];
        const ref=byId.get(owner?.id)||byId.get(nativeId)||byId.get("turn-"+nativeId);
        if(item.isUserQuery)activeGroup=ref?.group||null;
        if(ref) {
            lastGroup=ref.group;ref.group.items.push(item);
            if(!byTurn.has(ref.turn.id))byTurn.set(ref.turn.id,[]);
            byTurn.get(ref.turn.id).push(item);
        } else if(!item.element && activeGroup && /^aistudio-api:q\d+:h\d+$/.test(item.id||"")) {
            activeGroup.api.push(item);
        } else {
            // Keep native virtual/unknown rows in their original relative
            // position. Only proven stale rows are discarded, not every
            // upstream entry whose locator differs from our shell registry.
            if(owner&&!owner.isConnected || nativeId&&removed.has(nativeId))continue;
            if(!lastGroup)before.push(item);
            else {if(!after.has(lastGroup))after.set(lastGroup,[]);after.get(lastGroup).push(item);}
        }
    }
    const out=[...before];
    for(const group of groups.values()) {
        const users=group.turns.filter(forkStudioUser);
        // A scrollbar marker may point at an attachment-only shell preceding
        // the actual user text. Navigate the text shell when one is present.
        const query=group.items.find(x=>x.isUserQuery && x.text)||group.items.find(x=>x.isUserQuery);
        const prompt=users.find(forkStudioTextTurn)||users.find(t=>t.id===query?.element?.closest("ms-chat-turn")?.id)||
            users.find(t=>!forkStudioMounted(t))||users[0];
        const promptContent=prompt?.querySelector(".user-prompt-container");
        const promptIsFile=prompt && forkStudioMounted(prompt) && !forkStudioTextTurn(prompt) && forkStudioFiles(prompt).length>0;
        let queryRow=null;
        if(showUserQueries && prompt && !promptIsFile) {
            const cached=cache.get(prompt.id)?.find(x=>x.isUserQuery);
            let text=query?.text||cached?.text||"User prompt (not loaded)";
            if(!forkStudioMounted(prompt)&&cached?.text?.startsWith(text))text=cached.text;
            if (promptContent && forkStudioMounted(prompt) && (!query || query.isTruncated || query.element?.closest("ms-chat-turn")!==prompt)) {
                text=adapter.extractUserQueryText?.(promptContent)?.slice(0,640)||text;
            }
            const menu=forkTurnMenu(prompt);
            const row={...query,id:query?.id||"aistudio-user:"+prompt.id.replace(/^turn-/,""),level:0,
                isUserQuery:true,text,element:forkStudioMounted(prompt)?promptContent:null,
                xaStudioTurn:prompt.id,xaKind:"prompt",
                xaTurn:menu?prompt.id:(!forkStudioMounted(prompt)?cache.get(prompt.id)?.find(x=>x.isUserQuery)?.xaTurn:undefined)};
            queryRow=row;
            out.push(row);
        }
        const api=forkStudioCache.invalidApi.has(group.id)?null:forkStudioApiQuery(adapter,group,queryRow?.text||query?.text);
        const nonTextUsers=users.filter(t=>t!==prompt&&!forkStudioTextTurn(t));
        const attachments=api?.data.attachmentsByQueryIndex?.get(api.index);
        const attachmentCount=(attachments?.files?.length||0)+(attachments?.images?.length||0);
        const confirmedFileShells=attachmentCount>0&&attachmentCount===nonTextUsers.length;
        const observedHeadings=[],observedCode=[];
        const models=group.turns.filter(t=>!forkStudioUser(t)&&!forkStudioThinking(t));
        for(const turn of group.turns) {
            const mounted=forkStudioMounted(turn), prior=cache.get(turn.id)||[];
            const user=forkStudioUser(turn), thought=forkStudioThinking(turn);
            let rows=[];
            if(!mounted) {
                rows=prior.filter(x=>!x.isUserQuery).map(x=>({...x,element:null}));
                if(!rows.length&&confirmedFileShells&&nonTextUsers.includes(turn)) {
                    const index=nonTextUsers.indexOf(turn);
                    rows.push({id:"xa-file:"+turn.id+":0",text:"File "+String(index+1).padStart(2,"0"),
                        level:1,element:null,xaFile:true,xaStudioTurn:turn.id,xaKind:"file",xaOrdinal:0,xaPendingFile:true});
                }
            } else {
                const menu=forkTurnMenu(turn);
                if(user) {
                    const files=forkStudioFiles(turn);
                    files.forEach((element,index)=>{
                        const direct=forkStudioDirectRemove(element,"file");
                        rows.push({id:"xa-file:"+turn.id+":"+index,text:forkStudioFilename(element,index),
                            level:1,element,xaFile:true,xaStudioTurn:turn.id,xaKind:"file",xaOrdinal:index,
                            xaDirect:!!direct,xaTurn:direct||menu&&forkStudioFileOnly(turn,element)?turn.id:undefined});
                    });
                } else if(thought) {
                    const element=turn.querySelector(forkStudioThoughtSelector)||turn;
                    const direct=forkStudioDirectRemove(element,"thinking");
                    if(menu||direct) rows.push({id:"xa-thinking:"+turn.id,text:"Thinking",level:1,
                        element,xaThinking:true,xaStudioTurn:turn.id,xaKind:"thinking",
                        xaDirect:!!direct,xaTurn:turn.id});
                } else {
                    for(const [index,element] of Array.from(turn.querySelectorAll(forkStudioThoughtSelector)).entries()) {
                        if(forkStudioDirectRemove(element,"thinking"))rows.push({
                            id:"xa-thinking:"+turn.id+":"+index,text:"Thinking",level:1,element,xaThinking:true,
                            xaStudioTurn:turn.id,xaKind:"thinking",xaOrdinal:index,xaDirect:true,xaTurn:turn.id
                        });
                    }
                    rows.push(...forkStudioHeadingRows(turn,adapter,byTurn.get(turn.id)||[]));
                    forkStudioCodeBlocks(turn).forEach((element,index)=>{
                        const sample=forkPreview(element);
                        const count=forkBlockLines(element);
                        if(!sample&&!count)return;
                        const language=(element.dataset.testLanguage||element.dataset.language||
                            element.querySelector("code")?.className?.match(/language-([\w+#.-]+)/)?.[1]||"Code").slice(0,30);
                        rows.push({id:"xa-code:"+turn.id+":"+(index+1),text:forkCodeLabel(language,index+1,count),
                            level:1,element,xaCode:true,xaStudioTurn:turn.id,xaKind:"code",xaOrdinal:index,xaSample:sample});
                    });
                    rows.sort((a,b)=>a.element===b.element?0:
                        a.element.compareDocumentPosition(b.element)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
                    let level=0;
                    for(const row of rows) {
                        if(row.xaCode) row.level=level+1;
                        else if(!row.xaThinking)level=row.level;
                    }
                    if(menu) {const first=rows.find(x=>!x.xaThinking);if(first)first.xaTurn=turn.id;}
                }
                const summaries=queryRow?.xaStudioTurn===turn.id?[queryRow,...rows]:rows;
                // Limit cache to 512 turns and 96 rows per turn. Remove element
                // references and transient live data. Replace when content mounts.
                cache.delete(turn.id);
                if(summaries.length) cache.set(turn.id,summaries.slice(0,96).map(x=>({...x,element:null})));
            }
            observedHeadings.push(...rows.filter(x=>x.xaKind==="heading"));
            observedCode.push(...rows.filter(x=>x.xaCode));
            out.push(...rows.filter(x=>forkStudioSpecial(x)||x.level<=maxLevel));
        }
        // Reconcile fallback entries by occurrence. The upstream adapter only
        // emits its API headings when no heading from that reply is mounted;
        // the cached snapshot can fill a partially mounted multi-shell reply.
        if(models.some(t=>!forkStudioMounted(t))&&!forkStudioCache.invalidApi.has(group.id)){
            let headings=group.api;
            const data=api?.data.headingsByQueryIndex?.get(api.index);
            if(Array.isArray(data))headings=data.map((h,index)=>({id:"aistudio-api:q"+api.index+":h"+index,
                level:h.level,text:h.text.slice(0,200),isTruncated:h.text.length>200,element:null,wordCount:h.wordCount}));
            const key=x=>x.level+":"+x.text.replace(/\s+/g," ").trim().slice(0,200);
            for(const item of forkStudioMissing(headings,observedHeadings,key))if(item.level<=maxLevel)
                out.push({...item,xaStudioTurn:models.length===1?models[0].id:undefined,
                    xaStudioGroup:group.id,xaKind:"heading",xaOrdinal:-1});
            if(api){
                const codes=forkStudioApiCode(api).map(({sample,language,count},index)=>({
                    id:"xa-api-code:"+group.id+":"+index,text:forkCodeLabel(language,index+1,count),
                    level:1,element:null,xaCode:true,xaStudioTurn:models.length===1?models[0].id:undefined,
                    xaStudioGroup:group.id,xaKind:"code",xaOrdinal:index,xaSample:sample,xaApi:true
                }));
                out.push(...forkStudioMissing(codes,observedCode,x=>x.xaSample));
            }
        }
        // For unfamiliar shell layouts, keep the adapter's virtual rows if it
        // cannot be inferred whether a model shell is present.
        if(!models.length&&!forkStudioCache.invalidApi.has(group.id))out.push(...group.api.filter(x=>x.level<=maxLevel));
        out.push(...(after.get(group)||[]));
    }
    let retainedRows=0;
    for(const rows of cache.values())retainedRows+=rows.length;
    while(cache.size>512||retainedRows>3000){
        const id=cache.keys().next().value;
        retainedRows-=cache.get(id).length;
        cache.delete(id);
    }
    return out;
}
// Resolve by stable turn identity before acting. A placeholder's geometry can
// change when Angular mounts it, so scroll once to the shell, wait only for
// that turn, then let the existing outline navigation align the actual target.
function forkStudioTarget(turn,node) {
    if(!turn||!forkStudioMounted(turn)) return null;
    if(node.xaKind==="prompt") return turn.querySelector(".user-prompt-container")||null;
    if(node.xaKind==="file") {
        const element=forkStudioFiles(turn)[node.xaOrdinal];
        return element && (node.xaPendingFile&&forkStudioFiles(turn).length===1 || forkStudioFilename(element,node.xaOrdinal)===node.text) ? element:null;
    }
    if(node.xaKind==="thinking") {
        if(node.xaDirect && Number.isInteger(node.xaOrdinal))return Array.from(turn.querySelectorAll(forkStudioThoughtSelector))[node.xaOrdinal]||null;
        return forkStudioThinking(turn)?turn.querySelector(forkStudioThoughtSelector)||turn:null;
    }
    if(node.xaKind==="code") {
        const blocks=forkStudioCodeBlocks(turn), element=blocks[node.xaOrdinal];
        if(!node.xaApi||node.xaStudioTurn)return element&&forkPreview(element)===node.xaSample?element:null;
        const matches=blocks.filter(el=>forkPreview(el)===node.xaSample);
        return matches.length===1?matches[0]:null;
    }
    const allHeadings=forkStudioHeadings(turn);
    const headings=allHeadings.filter(el=>Number(el.tagName.slice(1))===node.level);
    const text=node.text.replace(/\s+/g," ").trim();
    const matches=headings.filter(el=>forkStudioHeadingText(el)===text ||
        node.isTruncated && forkStudioHeadingText(el).startsWith(text));
    if(matches.length===1)return matches[0];
    const ordinal=allHeadings[node.xaOrdinal];
    return matches.includes(ordinal)?ordinal:null;
}
async function forkStudioResolve(node) {
    const root=document.querySelector("ms-chat-session");
    if(!root)return null;
    const path=location.pathname, seq=++forkStudioNavigation;
    if(typeof xy==="function")xy();
    const current=()=>seq===forkStudioNavigation && path===location.pathname && root.isConnected &&
        document.querySelector("ms-chat-session")===root;
    const find=()=>node.xaStudioTurn && document.getElementById(node.xaStudioTurn);
    let turn=find(), candidates=[];
    if(turn && root.contains(turn)) candidates=[turn];
    else if(node.xaStudioGroup) {
        const {groups}=forkStudioShells(root);
        const group=Array.from(groups.values()).find(g=>g.id===node.xaStudioGroup);
        if(group) candidates=group.turns.filter(t=>!forkStudioUser(t)&&!forkStudioThinking(t));
    }
    if(!candidates.length||candidates.length>4)return null;
    // For API headings with multiple response shells, inspect only this group.
    // Avoid sweeping the entire chat and avoid navigating a duplicate heading.
    const hits=[];
    for(const shell of candidates) {
        if(!current()||!shell.isConnected)return null;
        let target=forkStudioTarget(shell,node);
        if(target){hits.push({shell,target});continue;}
        // Align the start of the shell rather than its center: a very tall
        // answer can otherwise leave its requested content virtualized.
        shell.scrollIntoView({block:"start",behavior:"instant",__bypassLock:true});
        for(let i=0;i<20 && current();i++) {
            await new Promise(resolve=>setTimeout(resolve,65));
            if(!shell.isConnected||!current())return null;
            target=forkStudioTarget(shell,node);
            if(target)break;

        }
        if(target) hits.push({shell,target});
        if(candidates.length===1)break;
    }
    if(!current()||hits.length!==1)return null;
    const hit=hits[0];
    if(!hit.target.isConnected) {
        hit.shell.scrollIntoView({block:"center",behavior:"instant",__bypassLock:true});
        for(let i=0;i<20&&current();i++) {
            await new Promise(resolve=>setTimeout(resolve,65));
            const target=forkStudioTarget(hit.shell,node);
            if(target&&current())return target;
        }
        return null;
    }
    return hit.target;
}

const forkChatUser='[data-message-author-role="user"],[data-content-search-unit-key$=":user"]';
const forkChatAnswer='[data-message-author-role="assistant"],[data-content-search-unit-key$=":assistant"],[data-dil-response],[data-markdown-text-style="assistant-message"],[data-turn-response="answer"]';
function forkHasChatTurns() {
    return location.hostname==="chatgpt.com" && !!document.querySelector("main [data-turn-key],main [data-message-author-role]");
}
// The Work transcript uses stable content-search units instead of the classic
// article. Preserve upstream rows (including virtual anchors), and recover
// only missing mounted items within known submitted message containers.
function forkChatGPTMounted(items,adapter,maxLevel,showUserQueries) {
    const root=document.querySelector?.("main");
    if(!root?.querySelector("[data-turn-key]"))return items;
    const known=new Set(items.map(x=>x.element).filter(Boolean));
    const extra=[];
    if(showUserQueries)for(const el of root.querySelectorAll('[data-content-search-unit-key$=":user"]')){
        if(known.has(el)||items.some(x=>x.isUserQuery&&x.element?.isConnected&&(el.contains(x.element)||x.element.contains(el))))continue;
        if(adapter.isExcludedChatGPTNode?.(el)||el.closest("[hidden],[inert]")||el.querySelector("[contenteditable=true],textarea"))continue;
        const bubble=el.querySelector('[data-user-message-bubble="true"]')||el;
        const text=(adapter.extractUserQueryText?.(el)||bubble.textContent||"").trim();
        if(!text)continue;
        const id=el.closest("[data-turn-key]")?.getAttribute("data-turn-key")||el.getAttribute("data-content-search-unit-key");
        if(items.some(x=>x.isUserQuery&&(x.id===id||x.navigationId===id)))continue;
        extra.push({id:"xa-work-user:"+id,text:text.slice(0,640),isTruncated:text.length>640,level:0,isUserQuery:true,element:el});
    }
    const headingOccurrences=new Map();
    for(const el of root.querySelectorAll("h1,h2,h3,h4,h5,h6")){
        const level=Number(el.tagName.slice(1));
        if(level>maxLevel||!el.closest(forkChatAnswer)||el.closest(forkChatUser)||
            el.matches("[data-conversation-role],.sr-only")||el.closest("[hidden],[aria-hidden=true],[inert],pre,code,[contenteditable=true]")||
            adapter.shouldSkipOutlineHeading?.(el))continue;
        const text=el.textContent?.trim();
        if(!text)continue;
        const turn=el.closest("[data-turn-key]")?.getAttribute("data-turn-key");
        if(!turn)continue;
        const key=turn+":"+level+":"+text,ordinal=headingOccurrences.get(key)||0;
        headingOccurrences.set(key,ordinal+1);
        if(!known.has(el))extra.push({id:"xa-work-heading:"+key+":"+ordinal,level,text,element:el});
    }
    // Merge additional live items in document order without moving virtual
    // anchors relative to one another.
    if(!extra.length)return items;
    extra.sort((a,b)=>a.element.compareDocumentPosition(b.element)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
    const out=[];let cursor=0;
    for(const item of items){
        if(item.element?.isConnected)while(cursor<extra.length&&extra[cursor].element.compareDocumentPosition(item.element)&Node.DOCUMENT_POSITION_FOLLOWING)out.push(extra[cursor++]);
        out.push(item);
    }
    out.push(...extra.slice(cursor));return out;
}
function forkChatGPTFiles(items,adapter) {
    if(typeof adapter.extractChatGPTFileName!=="function")return items;
    const result=[];
    for(const item of items) {
        result.push(item);
        if(!item.isUserQuery||!item.element?.isConnected)continue;
        const message=item.element.closest(forkChatUser)||item.element.querySelector(forkChatUser);
        const owner=message?.closest('article[data-turn="user"]')||message;
        if(!owner || owner.querySelector("[contenteditable=true],textarea"))continue;
        const files=[];
        for(const element of owner.querySelectorAll('[role="group"][aria-label],[class*="file-tile"]')) {
            if(files.some(x=>x.element.contains(element)))continue;
            const name=adapter.extractChatGPTFileName(element);
            if(name){files.push({element,name});}
        }
        for(const element of adapter.getChatGPTExportImages?.(owner)||[]) {
            if(!adapter.isExportableChatGPTImage?.(element)||files.some(x=>x.element.contains(element)))continue;
            files.push({element,name:element.alt?.trim()||""});
        }
        files.forEach(({element,name},index)=>result.push({
            id:"xa-file:"+(message?.dataset.messageId||item.id||item.text.slice(0,80))+":"+index,
            text:(name||"File "+String(index+1).padStart(2,"0")).slice(0,200),level:1,element,xaFile:true
        }));
    }
    return result;
}
// ChatGPT uses mounted block wrappers. AI Studio has a separate shell-aware path.
function forkOutline(items, adapter, showUserQueries=true, maxLevel=6) {
    if(location.hostname==="aistudio.google.com") return forkStudioOutline(items,adapter,showUserQueries,maxLevel);
    if(location.hostname!=="chatgpt.com") return items;
    items=forkChatGPTMounted(items,adapter,maxLevel,showUserQueries);
    const root=adapter.getOutlineExtractionContainer?.() || document.querySelector("main");
    if(!root)return items;
    const blocks=root.querySelectorAll('[data-code-block="true"], [data-markdown-copy="code-block"], [data-message-author-role="assistant"] pre');
    if(!blocks.length)return forkChatGPTFiles(items,adapter);
    const anchors=[];
    items.forEach((item,index)=>{
        const el=item.element;
        if(el?.isConnected && root.contains(el)) anchors.push({el,index});
    });
    let a=0,cursor=0;
    const result=[],counts=new Map();
    for(const block of blocks) {
        if(block.matches("pre") && block.closest('[data-code-block="true"],[data-markdown-copy="code-block"]'))continue;
        if(block.closest(forkChatUser+', [contenteditable="true"]'))continue;
        const owner=block.closest(forkChatAnswer);
        if(!owner)continue;
        const sample=forkPreview(block);
        const count=forkBlockLines(block);
        if(!sample&&!count)continue;
        while(a<anchors.length && (anchors[a].el.compareDocumentPosition(block)&Node.DOCUMENT_POSITION_FOLLOWING))a++;
        const pos=a?anchors[a-1].index+1:(anchors[0]?.index??0);
        while(cursor<pos)result.push(items[cursor++]);
        const previous=items[pos-1],ordinal=(counts.get(owner)||0)+1;
        counts.set(owner,ordinal);
        const language=(block.dataset.language||block.dataset.testLanguage||
            block.querySelector("code")?.className?.match(/language-([\w+#.-]+)/)?.[1]||"Code").slice(0,30);
        const message=owner.dataset.messageId||owner.id||
            block.closest("[data-dil-message-id]")?.dataset.dilMessageId||
            owner.closest("[data-turn-key]")?.dataset.turnKey||previous?.id||"row-"+pos;
        result.push({element:block,isUserQuery:false,xaCode:true,level:(previous?.level||0)+1,
            id:"xa-code:"+message+":"+ordinal,text:forkCodeLabel(language,ordinal,count),xaSample:sample});
    }
    while(cursor<items.length) result.push(items[cursor++]);
    return forkChatGPTFiles(result,adapter);
}
async function forkCopyCode(node) {
    let element=node.element;
    if((node.xaStudioTurn||node.xaStudioGroup) && (!element?.isConnected ||
        forkStudioTarget(element.closest("ms-chat-turn"),node)!==element))element=await forkStudioResolve(node);
    const source = forkSource(element);
    if (!source) return Fd("Code unavailable. Scroll to the reply and try again.");
    try {
        await navigator.clipboard.writeText(source);
    } catch {
        const input = document.createElement("textarea"), active = document.activeElement;
        try {
            input.value = source;
            input.style.cssText = "position:fixed;left:-10000px;top:0";
            document.body.append(input);
            input.select();
            if (!document.execCommand("copy")) throw new Error();
        } catch { return Fd(he("copyFailed")); }
        finally { input.remove(); active?.focus?.({preventScroll:true}); }
    }
    Fd("Code copied",1200);
}
function ForkCopy({node}) {
    return r.createElement("button",{type:"button",className:"xa-copy","aria-label":"Copy code",title:"Copy code",
        onClick:event=>{event.stopPropagation();forkCopyCode(node);}},
        r.createElement("svg", {width:14,height:14,viewBox:"0 0 16 16","aria-hidden":true,
            fill:"none",stroke:"currentColor",strokeWidth:1.35,strokeLinejoin:"round"},
            r.createElement("path",{d:"M5 3H3v11h10V3h-2M5.5 1.5h5v3h-5zM5.5 8h5M5.5 11h4"})));
}

// Studio uses Angular CDK overlays outside the turn. Never guess from item
// number, CSS order, analytics IDs or a global button bearing a similar label.
function forkDeleteAction(menu) {
    const matches = Array.from(menu.querySelectorAll('button[role="menuitem"]')).filter(item => {
        if (item.disabled || item.getAttribute("aria-disabled")==="true" || !item.getClientRects().length) return false;
        const label = item.getAttribute("aria-label") || item.querySelector(".mat-mdc-menu-item-text > span:not([aria-hidden])")?.textContent || item.textContent;
        return /^(?:(?:delete|remove)(?: (?:this )?(?:turn|message|prompt|response))?|(?:(?:nachricht|antwort|prompt|beitrag) )?(?:löschen|entfernen))$/i.test(label.trim());
    });
    return matches.length===1 ? matches[0] : null;
}
let forkMenuBusy = false;
async function forkRemove(node) {
    if(forkMenuBusy)return;
    forkMenuBusy=true;
    try {
        // Reveal cached targets first. Destructive actions must use the exact
        // live target and same turn ID. No fallback to a nearby turn.
        const turnId=node.xaTurn;
        let element=node.element;
        if(node.xaStudioTurn) {
            const rect=element?.isConnected && element.getBoundingClientRect?.();
            if(!rect || rect.bottom<0 || rect.top>window.innerHeight)element=await forkStudioResolve(node);
        }
        const turn=element?.closest("ms-chat-turn");
        if(!turn || turn.id!==turnId || document.getElementById(turnId)!==turn)
            return Fd("Turn unavailable. Scroll to it and try again.");
        const same=()=>turn.isConnected && document.getElementById(turnId)===turn &&
            element.isConnected && element.closest("ms-chat-turn")===turn &&
            (!node.xaStudioTurn || forkStudioTarget(turn,node)===element);
        if(!same())return Fd("The target changed. Try again.");
        if(node.xaDirect) {
            const button=forkStudioDirectRemove(element,node.xaFile?"file":"thinking");
            if(button && same()){button.click();forkStudioWatch?.schedule();}
            else Fd("No unique remove control found.");
            return;
        }
        // File removal via a turn menu is permitted only for an isolated file
        // turn. Thinking removal must likewise refer to a dedicated activity.
        if(node.xaFile && !forkStudioFileOnly(turn,element) || node.xaThinking && !forkStudioThinking(turn))
            return Fd("No independent remove action found.");
        const trigger=forkTurnMenu(turn);
        const current=()=>same() && forkTurnMenu(turn)===trigger;
        if(!trigger||!current()||trigger.getAttribute("aria-expanded")==="true")
            return Fd("Open the turn menu in AI Studio.");
        const selector='.cdk-overlay-container [role="menu"]';
        const before=new Set(document.querySelectorAll(selector));
        trigger.click();
        // Click the unique native Delete action immediately. Any site-native
        // dialog remains untouched. Unrecognized or ambiguous menus stay open.
        for(let i=0;i<16;i++) {
            await new Promise(resolve=>setTimeout(resolve,35));
            if(!current())return;
            if(trigger.getAttribute("aria-expanded")!=="true")continue;
            const id=trigger.getAttribute("aria-controls")||trigger.getAttribute("aria-owns");
            const candidates=Array.from(document.querySelectorAll(selector)).filter(menu=>
                !before.has(menu)&&menu.getClientRects().length&&(!id||id===menu.id));
            if(candidates.length!==1)continue;
            const menu=candidates[0],action=forkDeleteAction(menu);
            if(!action)continue;
            const bound=trigger.getAttribute("aria-controls")||trigger.getAttribute("aria-owns");
            if(current() && trigger.getAttribute("aria-expanded")==="true" && menu.isConnected &&
                bound===id && (!bound||bound===menu.id) && forkDeleteAction(menu)===action){action.click();forkStudioWatch?.schedule();}
            return;
        }
        Fd("No unique remove action found. Check the AI Studio menu.");
    } finally {forkMenuBusy=false;}
}
function ForkRemove({node}) {
    const name=node.xaFile?"Remove attachment in AI Studio":node.xaThinking?"Remove thinking activity in AI Studio":
        node.isUserQuery?"Remove entire prompt turn in AI Studio":"Remove entire AI response turn in AI Studio";
    return r.createElement("button",{type:"button",className:"xa-remove",title:name,"aria-label":name,
        onClick:event=>{event.stopPropagation();forkRemove(node).catch(()=>Fd("Could not open the turn menu"));}},"×");
}

// Accept only the fields used by the three image/export call sites. In
// particular never forward a caller's cookie, body, credentials or headers.
function ophelImageRequest(options) {
    const url = new URL(options.url);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !(url.hostname === "googleusercontent.com" || url.hostname.endsWith(".googleusercontent.com")) ||
        (options.method || "GET").toUpperCase() !== "GET" || options.data != null) {
        throw new Error("Privileged request blocked by Ophel fork");
    }
    return GM_xmlhttpRequest({
        url:url.href, method:"GET", anonymous:true, timeout:30000,
        responseType:options.responseType, onload:options.onload,
        onerror:options.onerror, ontimeout:options.onerror, onabort:options.onerror,
        headers:location.hostname==="gemini.google.com" ?
            {Referer:"https://gemini.google.com/",Origin:"https://gemini.google.com"} : {}
    });
}

// Keep the parent's removal check out of the token stream. Rebind when a
// single-page application replaces body, html, or the host's direct parent.
function forkWatchHost(host, mount) {
    let parent, html;
    const observer = new MutationObserver(sync);
    function sync() {
        const target = document.body || document.documentElement;
        if (target && host.parentNode !== target) mount();
        if (parent===target && html===document.documentElement) return;
        observer.disconnect();
        parent=target;
        html=document.documentElement;
        for (const root of new Set([document,html,parent])) if (root) observer.observe(root,{childList:true});
    }
    sync();
    return observer;
}

// The existing theme manager owns persistence and native theme sync. Preserve
// all custom styles and the classic fallback. Derive only once at resource load.
function forkPresets(presets) {
    const light = new Set(["google-gradient","nordic","mono-pro","porcelain"]);
    const classic = presets.darkPresets.find(p=>p.id==="classic-dark") || presets.darkPresets[0];
    const colors = [
        ["Ember","#171411","#211d19","#322921","#ff9f56","#ffca91"],
        ["Copper","#121519","#1b2026","#2c323b","#ffa16d","#ffc09a"],
        ["Tangerine","#101013","#1c1c22","#2a2933","#ff883d","#ffb065"],
        ["Amber","#191712","#242218","#353023","#ffba52","#ffda8b"],
        ["Apricot","#201917","#2b2220","#3b2e2a","#ffae80","#ffcf9f"],
        ["Raspberry","#190f17","#261722","#3b2233","#ff638d","#ff9cbc"],
        ["Mulberry","#15121d","#201b2b","#33293f","#ff77a5","#f9a2c6"],
        ["Cherry","#151417","#211d22","#392930","#ff5e76","#ff94a0"],
        ["Pine","#0e1816","#162420","#233630","#58dda3","#99edc6"],
        ["Matcha","#141812","#1f271d","#303c2c","#a6db77","#c3eda1"]
    ];
    const extra = colors.map(([name,bg,card,hover,accent,alt])=>{
        const variables={...classic.variables};
        const focus="#f2f3f5";
        const palette={
            bg,"bg-secondary":card,"bg-tertiary":hover,"card-bg":card,"header-bg":card,
            "header-text":focus,"glass-text":"#d4d7de","text":focus,"text-secondary":"#cdd0d6",
            "text-tertiary":"#b3b8c2","text-on-primary":"#141316","primary":accent,"secondary":alt,
            "border":"#50545d","border-active":accent,"card-border":"#50545d","brand-border":accent,
            hover,"active-bg":hover,"input-bg":bg,"input-border":"#767b86","input-focus-border":accent,
            "input-focus-shadow":"0 0 0 2px "+accent+"44","shadow-brand":"0 2px 6px "+accent+"25",
            "checkbox-bg":accent,"tag-active-bg":accent+"38","selected-gradient":accent+"24",
            "brand-gradient":"linear-gradient(115deg,"+accent+","+alt+")","folder-bg-default":accent+"18",
            "folder-bg-expanded":accent+"32","outline-sync-bg":accent+"20","outline-sync-border":accent,
            "outline-locate-bg":accent+"25","outline-locate-border":alt,"outline-locate-shadow":accent+"55",
            "user-query-bg":accent+"18","user-query-hover-bg":accent+"25","code-bg":hover,
            "search-highlight-bg":"#966622","highlight-pulse":accent+"44","emoji-selected-bg":accent+"33"
        };
        for (const [k,v] of Object.entries(palette)) variables["--gh-"+k]=v;
        return {id:"xa-"+name.toLowerCase(),name,description:name+" dark",variables};
    });
    return {lightPresets:presets.lightPresets.filter(p=>light.has(p.id)),
        darkPresets:[classic,...extra,...presets.darkPresets.filter(p=>p!==classic)]};
}
