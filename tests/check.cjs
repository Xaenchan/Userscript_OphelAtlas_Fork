// tests/check.cjs 1.3.12.8 | Offline regression checks for the distributed fork.
// Node 18+. Use synthetic turns and a mock privileged API. Never contact an AI site.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
const out = read("Ophel-Atlas.user.js"), helpers = read("src/fork.js");
const meta = out.split("// ==/UserScript==")[0];
assert(out.includes(helpers) && out.includes(read("src/sidebar.css")));
assert.equal(meta.match(/^\/\/ @match +https:\/\//gm).length, 26);
assert.doesNotMatch(meta, /@match +(?:http:|https:\/\/\*)\/|WebDAV/);
assert.deepEqual(meta.match(/@connect +\S+/g), ["@connect            googleusercontent.com"]);
assert.doesNotMatch(out, /GM_(?:cookie|getTabs?|saveTab)|claudeSessionKeys|ophelAssistantMermaid/);
assert.equal(out.match(/GM_xmlhttpRequest\(/g).length, 1);
assert.equal(out.match(/ophelImageRequest\(/g).length, 4);
assert.equal(meta.match(/raw\.githubusercontent\.com\/Xaenchan\/Userscript_OphelAtlas_Fork\/main\/Ophel-Atlas\.user\.js/g).length, 2);
assert(out.indexOf("this.treeKey===m&&") < out.indexOf("this.captureTreeState(this.tree,g)"));
assert(out.includes("!forkStudioSpecial(e)&&i.push(l)"));
// Visible supplemental leaves must survive hidden ancestor headings, while
// ordinary descendants and manually hidden leaves stay hidden.
{
    const start=out.indexOf('const n=[],i=(e,r,xaHidden=false)=>');
    const end=out.indexOf('})(I,Ze)',start);
    assert(start>0&&end>start);
    const flatten=vm.runInNewContext('(e,t)=>{'+out.slice(start,end)+'}',{forkStudioSpecial:n=>!!n.xaCode});
    const code={index:3,xaCode:true,children:[]};
    const normal={index:4,children:[]};
    const heading={index:2,children:[code,normal]};
    const prompt={index:1,children:[heading]};
    assert.equal(flatten([prompt],{1:true,2:false,3:true,4:true}).map(r=>r.node.index).join(','),'1,3');
    assert.equal(flatten([prompt],{1:true,2:false,3:false,4:false}).map(r=>r.node.index).join(','),'1');
}
const location = {hostname:"chatgpt.com"};
const env = {location, URL, GM_xmlhttpRequest: x => x, Fd:()=>{}, setTimeout:fn=>fn(),
    Node:{DOCUMENT_POSITION_FOLLOWING:4}, window:{}, document:{}};
vm.runInNewContext(helpers, env);
const rows = env.forkReadRows({user:7,ai:"5"});
assert.equal(env.forkHeight({isUserQuery:true}, rows), 40);
assert.equal(env.forkHeight({},rows), 24);
assert.equal(env.forkHeight({},env.forkReadRows({ai:6})),104);
assert.equal(rows.code,1);
assert.equal(env.forkHeight({xaCode:true},env.forkReadRows({ai:5,code:2})),40);
assert.equal(env.forkCountLines(""),0);
assert.equal(env.forkCountLines("one\r\n\r\ntwo\r\n"),3);
assert.equal(env.forkCountLines("one\ntwo"),2);
assert.equal(env.forkCodeLabel("js",2,1),"js · 2 · 1 line");
assert.equal(env.forkCodeLabel("js",2,9),"js · 2 · 9 lines");

// Logical depth follows the actual hierarchy, not the numerical HTML rank.
// A lone H4 belongs at L2; H6 nested beneath it at L3; a new H2 is L2.
const depthRows=env.forkResponseDepths([
    {level:4,text:"First"},{level:6,text:"Nested"},{level:7,xaCode:true},
    {level:2,text:"Peer"},{level:5,text:"Nested peer"}
]);
assert.deepEqual(Array.from(depthRows,x=>x.xaDepth),[2,3,2,2,3]);
assert.equal(depthRows[2].xaTreeDepth,4);
assert.deepEqual(Array.from(depthRows,x=>x.level),[4,6,7,2,5]);
assert.equal(env.forkLanguage("js"),"JavaScript");
assert.equal(env.forkLanguage("md"),"Markdown");
assert.equal(env.forkLanguage("__proto__"),"__proto__");
assert.equal(env.forkCodeExtension("c++"),"cpp");
assert.equal(env.forkCodeExtension("python"),"py");
assert.equal(env.forkCodeExtension("__proto__"),"txt");
assert.equal(env.forkFilename("CON"),"_CON");
assert.equal(env.forkFilename("a/b:c?. "),"a b c");
assert.equal(env.forkDownloadName({xaCode:true,text:"python · 2 · 3 lines"},"py"),"code-02-Python.py");
assert.equal(env.forkPlainMarkdown("### Heading\n**bold**\n```js\n  a_b = \"**x**\";\n```"),"Heading\nbold\n  a_b = \"**x**\";");

// Mounted and virtual headings of the same upstream ChatGPT message must
// have one response parent, even if the virtual heading occurs first. A
// plain-text mounted response also receives a row without inventing sections.
{
    const oldDocument=env.document;
    env.document={querySelector:()=>null};
    const makeEl=(pos,parent=null,id=null)=>({pos,parentElement:parent,id,isConnected:true,
        getRootNode:()=>({}),getAttribute:key=>key==="data-message-id"?id:null,
        closest:()=>null,compareDocumentPosition:b=>pos<b.pos?4:2});
    const user=makeEl(1),answer=makeEl(2,null,"answer"),heading=makeEl(3,answer),plain=makeEl(4,null,"plain");
    const api={sessionId:"session",assistantByMessageId:new Map([["answer",{}]])};
    const adapter={getSessionId:()=>"session",apiOutlineData:api,resolveApiMessageId:el=>el===answer?"answer":null,
        getAssistantResponseElementsForCodeSearch:()=>[answer,plain]};
    const rows=[{id:"prompt",isUserQuery:true,level:0,text:"Prompt",element:user},
        {id:"answer::h4-Virtual::0",text:"Virtual",level:4,element:null},
        {id:"answer::h6-Mounted::0",text:"Mounted",level:6,element:heading}];
    const grouped=env.forkGroupResponses(rows,adapter);
    assert.deepEqual(Array.from(grouped,x=>x.id),["prompt","xa-response:answer","answer::h4-Virtual::0","answer::h6-Mounted::0","xa-response:plain"]);
    assert.equal(grouped[2].xaDepth,2);
    assert.equal(grouped[3].xaDepth,3);
    // Already-fetched history reports the exact ID even if the answer
    // contains no headings and its body has never mounted.
    const next=makeEl(5);
    api.visibleMessageIds=["prompt","answer","plainPrompt","virtualPlain","nextPrompt","plain"];
    api.slotByMessageId=new Map(api.visibleMessageIds.map((id,i)=>[id,i]));
    api.assistantByMessageId.set("virtualPlain",{messageId:"virtualPlain",turnUserMessageId:"plainPrompt",visibleSlot:3});
    api.assistantByMessageId.set("plain",{messageId:"plain",turnUserMessageId:"nextPrompt",visibleSlot:5});
    api.assistantMessageIdsByTurnUserId=new Map([["plainPrompt",["virtualPlain"]],["nextPrompt",["plain"]]]);
    adapter.resolveApiMessageId=el=>el===answer?"answer":el===plain?"plain":null;
    const history=env.forkGroupResponses([...rows,{id:"plainPrompt",isUserQuery:true,level:0,text:"Earlier prompt",element:null},
        {id:"nextPrompt",isUserQuery:true,level:0,text:"Next prompt",element:next}],adapter);
    assert.deepEqual(Array.from(history,x=>x.id),["prompt","xa-response:answer","answer::h4-Virtual::0","answer::h6-Mounted::0",
        "plainPrompt","xa-response:virtualPlain","nextPrompt","xa-response:plain"]);
    assert.equal(history[5].xaResponseMessage,"virtualPlain");
    // A native multi-message turn is not split into guessed virtual parents.
    api.assistantMessageIdsByTurnUserId.set("plainPrompt",["virtualPlain","sibling"]);
    assert(!env.forkGroupResponses(rows,adapter).some(x=>x.xaResponseMessage==="virtualPlain"));
    env.document=oldDocument;
}


// Exercise the generated scroll lock with the same setter that a virtual list uses.
function testManualScroll(hostname){
    let now=1000;
    class Element {
        get scrollTop(){return this.top||0}
        set scrollTop(value){this.top=value}
        scrollTo(options){this.scrollTop=options.top}
        scrollIntoView(){}
        matches(selector){return hostname==="aistudio.google.com"&&selector==="ms-autoscroll-container"}
        querySelector(){return hostname==="chatgpt.com"?{}:null}
    }
    const handlers={},window={Element,HTMLElement:Element,scrollTo(){},
        addEventListener:(type,fn)=>{handlers[type]=fn}};
    const start=out.indexOf("e.__ophelScrollLockInitialized=true;");
    const end=out.indexOf("const a=t.prototype.scrollTo;",start);
    assert(start>0&&end>start);
    const fragment=out.slice(start,end);
    vm.runInNewContext(fragment,{e:window,window,location:{hostname},
        document:{documentElement:{dataset:{}}},Date:{now:()=>now}});
    window.__ophelScrollLockEnabled=true;
    const el=new Element();
    el.scrollHeight=1000;
    el.clientHeight=100;
    el.scrollTop=200;
    assert.equal(el.scrollTop,200);
    el.scrollTop=0;
    el.scrollTop=900;
    assert.equal(el.scrollTop,0);
    handlers.wheel?.({isTrusted:true,type:"wheel"});
    el.scrollTop=900;
    assert.equal(el.scrollTop,900);
    now+=1100;
    el.scrollTop=0;
    el.scrollTop=900;
    assert.equal(el.scrollTop,0);
}
testManualScroll("chatgpt.com");
testManualScroll("aistudio.google.com");
const url = "https://lh3.googleusercontent.com/res";
for (const options of [{url,method:"POST"},{url,data:"x"},{url:"http://googleusercontent.com/"},
    {url:"https://googleusercontent.com.example.org/"},{url:"https://a@googleusercontent.com/"},
    {url:"https://googleusercontent.com:9999/"},{url:"file:///test"}])
    assert.throws(()=>env.ophelImageRequest(options));
const request=env.ophelImageRequest({url,headers:{Authorization:"test"},cookie:"test",anonymous:false});
assert(request.anonymous && !request.cookie && !request.headers.Authorization);
assert.equal(request.method,"GET");

const lightIds=["google-gradient","mono-pro","nordic","porcelain","unicorn-dream","mint"];
const presets=env.forkPresets({lightPresets:lightIds.map(id=>({id})),darkPresets:[{id:"classic-dark",variables:{}}]});
assert.equal(presets.lightPresets.length,4);
assert(!presets.lightPresets.some(x=>x.id==="unicorn-dream"));
assert.equal(new Set(presets.darkPresets.map(x=>x.id)).size,11);
function luminance(hex) {
    return hex.slice(1).match(/../g).reduce((sum, pair, i) => {
        const c = parseInt(pair,16)/255;
        return sum + [0.2126,0.7152,0.0722][i]*(c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
    },0);
}
for (const theme of presets.darkPresets.slice(1)) {
    const lum = key=>luminance(theme.variables["--gh-"+key])+0.05;
    for (const fg of ["text","text-secondary","text-tertiary","primary"])
        for (const bg of ["bg","card-bg","code-bg"])
            assert(lum(fg)/lum(bg)>=4.5,theme.name+" "+fg+" on "+bg);
    assert(lum("primary")/lum("text-on-primary")>=4.5);
}

// Two blocks, a heading and a later prompt. Preserve raw whitespace and order.
const owner={dataset:{messageId:"a"}};
const block=(source,pos)=>({pos,isConnected:true,dataset:{language:"js"},matches:()=>false,
    closest:sel=>sel.startsWith('[data-message-author-role="assistant"]')?owner:
        sel==="[data-chatgpt-copy-code]"?{getAttribute:()=>source}:null,querySelector:()=>null});
const first=block("  x = 1;\n",2), next=block("y();",3);
const root={contains:()=>true,querySelectorAll:()=>[first,next]};
const item=pos=>({id:"row"+pos,level:2,element:{isConnected:true,compareDocumentPosition:b=>pos<b.pos?4:2}});
const result=env.forkOutline([item(1),item(4)],{getOutlineExtractionContainer:()=>root});
assert.equal(result.map(x=>x.id).join(","),"row1,xa-code:a:1,xa-code:a:2,row4");
assert.equal(env.forkSource(first),"  x = 1;\n");
first.isConnected=false;
assert.equal(env.forkSource(first),null);
assert.equal(env.forkSource({isConnected:true,closest:()=>null,querySelector:()=>({textContent:"\n  a\n"})}),"\n  a\n");

// Simulate the CDK overlay becoming available after an explicit user click.
async function testRemove() {
    location.hostname="aistudio.google.com";
    let expanded=false, clicks=0, controls="menu", buttons=[];
    const visible=()=>[{}];
    const action=textContent=>({textContent,getAttribute:()=>null,querySelector:()=>null,
        getClientRects:visible,click:()=>clicks++});
    const menu={id:"menu",isConnected:true,querySelectorAll:()=>buttons,getClientRects:visible};
    const turn={id:"turn",isConnected:true,querySelectorAll:()=>[trigger]};
    const trigger={closest:s=>s==="ms-chat-turn"?turn:null,click:()=>{expanded=!expanded},
        getAttribute:s=>s==="aria-expanded"?String(expanded):s==="aria-controls"?controls:null};
    const node={text:"sample",xaTurn:turn.id,element:{isConnected:true,closest:()=>turn}};
    env.document={querySelectorAll:()=>expanded?[menu]:[],getElementById:()=>turn};
    env.window.confirm=()=>{throw Error("unexpected script confirmation")};
    async function run(items) {
        expanded=false;
        buttons=items;
        await env.forkRemove(node);
    }
    const remove=action("Delete turn");
    await run([remove]);
    assert.equal(clicks,1);
    for (const items of [[],[action("")],[action("Delete chat")],[remove,remove],
        [{...remove,disabled:true}],[{...remove,getClientRects:()=>[]}]]) await run(items);
    controls="unrelated";
    await run([remove]);
    controls="menu";
    turn.id="recycled";
    await run([remove]);
    assert.equal(clicks,1);
    turn.id="turn";
    await run([action("Copy"),action("Nachricht löschen")]);
    assert.equal(clicks,2);
}
// Retained file rows must resolve the actual attachment, never a different file.
async function testStudio() {
    location.pathname="/chat/test";
    let mounted=false, filename="example.txt", scrollCount=0;
    const file={isConnected:true,closest:sel=>sel==="ms-chat-turn"?turn:null,
        querySelector:sel=>sel===".name"?{textContent:filename}:null,getAttribute:()=>null};
    const turn={id:"stable-turn",isConnected:true,
        querySelector:()=>mounted?file:null,querySelectorAll:()=>mounted?[file]:[],
        scrollIntoView:()=>{mounted=true;scrollCount++}};
    const root={isConnected:true,contains:el=>el===turn};
    env.document={querySelector:()=>root,getElementById:id=>id===turn.id?turn:null};
    const node={xaStudioTurn:turn.id,xaKind:"file",xaOrdinal:0,text:filename};
    assert.equal(await env.forkStudioResolve(node),file);
    assert.equal(scrollCount,1);
    filename="different.txt";
    assert.equal(await env.forkStudioResolve(node),null);
    const adapter={getSessionId:()=>"test",apiOutlineData:{sessionId:"test",
        userQueries:[{text:"A sufficiently long prompt for matching",queryIndex:1},{text:"duplicate",queryIndex:2},{text:"duplicate",queryIndex:3}],
        replyMarkdownByQueryIndex:new Map([[1,"Intro\n\`\`\`js\n  sample();\n\`\`\`"]])}};
    const match=env.forkStudioApiQuery(adapter,{api:[]},"A sufficiently long prompt for matching");
    assert.equal(match.index,1);
    assert.equal(env.forkStudioApiQuery(adapter,{api:[]},"duplicate"),null);
    assert.equal(env.forkStudioApiCode(match)[0].sample,"sample();");
    assert.equal(env.forkStudioApiCode(match)[0].language,"js");
    assert.equal(env.forkStudioApiCode(match)[0].count,1);
    const cache=env.forkStudioSession(root,adapter);
    cache.set("test",[]);
    assert(cache.has("test"));
    location.pathname="/chat/other";
    assert.equal(env.forkStudioSession(root,adapter).size,0);
    assert.equal(env.forkHeight({xaFile:true},rows),20);
    assert.equal(env.forkHeight({xaThinking:true},rows),20);
}
// A partial multi-model reply must keep its missing API siblings while
// avoiding duplicates, including repeated identical headings or code samples.
const headings=[{text:"Same"},{text:"Same"},{text:"Other"}];
assert.equal(env.forkStudioMissing(headings,[{text:"Same"}],x=>x.text).map(x=>x.text).join(","),"Same,Other");
assert.equal(env.forkStudioMissing(headings,headings,x=>x.text).length,0);
// Exercise model vs thought classification on a real shape: a thought host
// with an independent normal heading is a mixed response, not thought-only.
const inside={closest:()=>({})},outside={closest:()=>null};
const host=children=>({matches:()=>true,querySelector:()=>inside,querySelectorAll:()=>children});
assert(env.forkStudioThinking(host([inside])));
assert(!env.forkStudioThinking(host([inside,outside])));
assert(!env.forkStudioMounted({querySelector:()=>({childElementCount:0})}));
const heading=(text,level)=>({textContent:text,tagName:"H"+level,closest:()=>null,isConnected:true});
const h2=heading("Mounted heading",2),h4=heading("Deep heading",4);
const mixed={id:"turn-mixed",querySelectorAll:()=>[h2,h4]};
const recovered=env.forkStudioHeadingRows(mixed,{},[{id:"original",text:h2.textContent,element:h2,level:2}]);
assert.equal(recovered.length,2);
assert.equal(recovered[0].id,"original");
assert.equal(recovered[1].level,4);
assert.equal(recovered[1].xaStudioTurn,"turn-mixed");
async function testVirtualResponse(){
    location.hostname="chatgpt.com";
    const previous=env.document;
    env.document={querySelector:()=>null};
    const root={isConnected:true,closest:()=>null,parentElement:null,getRootNode:()=>({}),contains:el=>el===body,textContent:"A complete answer"};
    const body={isConnected:true,contains:()=>false};
    const meta={messageId:"plain",turnUserMessageId:"prompt",visibleSlot:2,queryIndex:1};
    const api={sessionId:"current",assistantByMessageId:new Map([["plain",meta]])};
    let finished=0,probes=0,cancelled=false;
    const adapter={apiOutlineData:api,getSessionId:()=>"current",startOutlineNavSession:()=>({}),
        getAssistantResponseElementsForCodeSearch:()=>[root],resolveApiMessageId:el=>el===root?"plain":null,
        probeAndLocateTarget:async(spec,data)=>{probes++;assert.equal(spec.kind,"message");assert.equal(spec.messageId,"plain");
            assert.equal(spec.visibleSlot,2);assert.equal(data,api);return {element:body};},
        isNavStateCancelled:()=>cancelled,finishOutlineNavSession:()=>finished++};
    const node={xaResponse:true,xaResponseMessage:"plain",text:"AI response"};
    assert.equal(await env.forkResolveActionElement(node,adapter),root);
    cancelled=true;
    assert.equal(await env.forkResolveActionElement(node,adapter),null);
    assert.equal(await env.forkResolveActionElement({...node,xaResponseMessage:"unknown"},adapter),null);
    assert.equal(probes,2);assert.equal(finished,2);
    let responseBody=null;
    const shell={isConnected:true,matches:()=>true,querySelector:()=>responseBody,textContent:"ChatGPT said:"};
    assert.equal(env.forkChatResponseReady(shell,adapter,api),false);
    let attempts=0;
    assert.equal(await env.forkWaitChatResponse(()=>{
        if(++attempts===3)responseBody={textContent:"Complete answer"};
        return shell;
    },adapter,"current"),shell);
    assert.equal(attempts,3);
    env.document=previous;
}
testRemove().then(testStudio).then(testVirtualResponse).then(()=>console.log("Ophel fork checks passed")).catch(error=>{
    console.error(error);
    process.exitCode=1;
});
