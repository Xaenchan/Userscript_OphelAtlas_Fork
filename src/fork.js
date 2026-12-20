// Ophel Atlas fork 1.3.12.1 | injected inside the upstream strict-mode closure.
// Keep site data in the existing adapter. Only mounted DOM nodes can supply live
// code or destructive actions. Never cache conversation text in GM storage here.
const forkRowsKey = "xaenchan.outlineRows.v1";
function forkReadRows(value) {
    const lines = (n, fallback) => Number.isInteger(n) && n >= 1 && n <= 6 ? n : fallback;
    return {user: lines(value?.user, 2), ai: lines(value?.ai, 1)};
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
    return 8 + 16 * (node.isUserQuery ? rows.user : rows.ai);
}
function ForkLinePicker({rows, change}) {
    const el = r.createElement;
    return el("div", {className:"xa-lines", role:"group", "aria-label":"Outline lines"},
        ...["user","ai"].map(key => {
            const name = key === "user" ? "User" : "AI";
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
    const raw = block.closest("[data-chatgpt-copy-code]")?.getAttribute("data-chatgpt-copy-code");
    return raw || (block.querySelector("pre code") || block.querySelector("pre"))?.textContent || null;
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
// Preserve adapter order (which can contain unmounted API rows). Merge the
// ordered mounted anchors and blocks in one pass, without scanning per row.
function forkOutline(items, adapter) {
    const studio = location.hostname === "aistudio.google.com";
    if (!studio && location.hostname !== "chatgpt.com") return items;
    const root = studio ? document.querySelector("ms-chat-session") :
        adapter.getOutlineExtractionContainer?.() || document.querySelector("main");
    if (!root) return items;
    const selector = studio ? 'ms-chat-turn .chat-turn-container.model ms-code-block' :
        '[data-code-block="true"], [data-markdown-copy="code-block"], [data-message-author-role="assistant"] pre';
    const blocks = root.querySelectorAll(selector);
    if (!studio && !blocks.length) return items;
    // Some adapters reuse their item objects. A transient menu capability must
    // disappear when a turn is recycled, disabled or moves off the page.
    if (studio) items = items.slice();
    const turns = new Set(), anchors = [];
    items.forEach((item, index) => {
        const el = item.element;
        if (!el?.isConnected || !root.contains(el)) return;
        if (blocks.length) anchors.push({el,index});
        if (studio) {
            const turn = el.closest("ms-chat-turn");
            if (turn && !turns.has(turn) && forkTurnMenu(turn)) {
                items[index] = {...item, xaTurn:turn.id};
                turns.add(turn);
            }
        }
    });
    if (!blocks.length) return items;
    let a=0, cursor=0;
    const result=[], counts=new Map();
    for (const block of blocks) {
        if (block.matches("pre") && block.closest('[data-code-block="true"],[data-markdown-copy="code-block"]')) continue;
        if (block.closest('ms-thought-chunk,[data-message-author-role="user"],[contenteditable="true"],ms-user-query,.user-prompt-container')) continue;
        const owner = studio ? block.closest("ms-chat-turn") :
            block.closest('[data-message-author-role="assistant"],[data-markdown-text-style="assistant-message"],[data-turn-response="answer"]');
        if (!owner) continue;
        const sample = forkPreview(block);
        if (!sample) continue;
        while (a<anchors.length && (anchors[a].el.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING)) a++;
        const pos = a ? anchors[a-1].index + 1 : (anchors[0]?.index ?? 0);
        while (cursor<pos) result.push(items[cursor++]);
        const previous = items[pos-1];
        const ordinal = (counts.get(owner)||0)+1;
        counts.set(owner,ordinal);
        const language = (block.dataset.language || block.dataset.testLanguage ||
            block.querySelector("code")?.className?.match(/language-([\w+#.-]+)/)?.[1] || "Code").slice(0,30);
        const message = owner.dataset.messageId || owner.id ||
            block.closest("[data-dil-message-id]")?.dataset.dilMessageId ||
            owner.closest("[data-turn-key]")?.dataset.turnKey || previous?.id || "row-"+pos;
        const code = {element:block, isUserQuery:false, xaCode:true,
            level:Math.min(6,(previous?.level||0)+1), id:"xa-code:"+message+":"+ordinal,
            text:language+" · "+ordinal+"  "+sample};
        if (studio && !turns.has(owner) && forkTurnMenu(owner)) {
            code.xaTurn=owner.id;
            turns.add(owner);
        }
        result.push(code);
    }
    while (cursor<items.length) result.push(items[cursor++]);
    return result;
}
async function forkCopyCode(node) {
    const source = forkSource(node.element);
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
    if (forkMenuBusy) return;
    const turn = node.element?.closest("ms-chat-turn"), trigger = forkTurnMenu(turn);
    const element = node.element, turnId = node.xaTurn;
    const current = () => trigger && turn.id===turnId && node.element===element && element?.closest("ms-chat-turn")===turn &&
        document.getElementById(turnId)===turn && forkTurnMenu(turn)===trigger;
    if (!current() || trigger.getAttribute("aria-expanded")==="true") return Fd("Open the turn menu in AI Studio.");
    forkMenuBusy = true;
    try {
        const selector = '.cdk-overlay-container [role="menu"]';
        const before = new Set(document.querySelectorAll(selector));
        trigger.click();
        // Wait only on an explicit click. Leave an unrecognized menu open for the user.
        for (let i=0;i<16;i++) {
            await new Promise(resolve=>setTimeout(resolve,35));
            if (!current()) return;
            if (trigger.getAttribute("aria-expanded")!=="true") continue;
            const id = trigger.getAttribute("aria-controls") || trigger.getAttribute("aria-owns");
            const candidates = Array.from(document.querySelectorAll(selector)).filter(menu =>
                !before.has(menu) && menu.getClientRects().length && (!id || id===menu.id));
            if (candidates.length!==1) continue;
            const menu = candidates[0], action = forkDeleteAction(menu);
            if (!action) continue;
            const preview = node.text.replace(/\s+/g," ").slice(0,95);
            if (!window.confirm("Remove the entire "+(node.isUserQuery?"user prompt":"AI response")+" in AI Studio?\n\n"+preview)) {
                if (current() && trigger.getAttribute("aria-expanded")==="true") trigger.click();
                return;
            }
            const bound = trigger.getAttribute("aria-controls") || trigger.getAttribute("aria-owns");
            if (current() && trigger.getAttribute("aria-expanded")==="true" && menu.isConnected &&
                bound===id && (!bound || bound===menu.id) &&
                forkDeleteAction(menu)===action) action.click();
            return;
        }
        Fd("No unique remove action found. Check the AI Studio menu.");
    } finally { forkMenuBusy=false; }
}
function ForkRemove({node}) {
    const name = node.isUserQuery ? "Remove entire prompt in AI Studio" : "Remove entire AI response in AI Studio";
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
