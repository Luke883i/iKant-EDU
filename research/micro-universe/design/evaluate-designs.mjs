function designSpace(){
 const repRequired="typed roles context provenance scope plurality canonical bounded".split(" "), infRequired="bounded proof unknown transfer abstract instantiate dialectic counterfactual revision nonamplification".split(" "), delRequired="freeze heldout equalinfo consumer paired negative handoff onewriter rollback conditional offline externalhonesty".split(" ");
 const list=(prefix,rows,required)=>rows.map(([name,features,cost],i)=>({id:prefix+String(i+1).padStart(2,"0"),name,features:features==="ALL"?required:features.split(" "),cost}));
 const representation=list("R",[
 ["Attributed text","provenance scope plurality",[0,0,0,0,1]],
 ["Flat typed binary graph","typed provenance scope plurality canonical",[0,0,0,1,2]],
 ["Canonical typed role tuples and nested contexts","ALL",[0,0,0,1,2]],
 ["Typed attributed hypergraph","ALL",[0,0,0,2,3]],
 ["Embedded restricted Datalog","ALL",[0,0,0,2,3]],
 ["RDF named graph with external OWL reasoner","typed roles context provenance scope plurality canonical",[1,0,1,3,4]],
 ["Vector-only embedding index","scope",[1,0,1,2,2]],
 ["Typed frames with canonical reification","ALL",[0,0,0,2,3]],
 ["Persistent personal world graph","ALL",[0,1,0,3,4]],
 ["Probabilistic graphical world model","typed roles context provenance scope canonical",[1,0,1,3,4]]],repRequired);
 const inference=list("I",[
 ["Lexical retrieval","bounded",[0,0,0,0,1]],
 ["Typed rule lookup","bounded proof unknown",[0,0,0,1,1]],
 ["Relational analogy only","bounded proof unknown transfer abstract",[0,0,0,1,2]],
 ["Bounded typed composition, structural mapping, explicit worlds, revision references","ALL",[0,0,0,1,4]],
 ["Bounded proof search and alternative model replay","ALL",[0,0,0,2,5]],
 ["Provider-dependent proposal plus local verifier","ALL",[0,0,1,2,5]],
 ["Unbounded recursive graph search","proof unknown transfer abstract instantiate dialectic counterfactual revision nonamplification",[0,0,0,2,4]],
 ["Closed-world single interpretation","bounded proof transfer abstract instantiate counterfactual revision",[0,0,0,1,3]],
 ["Causal simulator only","bounded proof unknown counterfactual revision nonamplification",[0,0,0,1,3]],
 ["Bounded relational engine with additional independent proof kernel","ALL",[0,0,0,2,4]]],infRequired);
 const delivery=list("D",[
 ["Research report only","freeze negative",[0,0,0,0,1]],
 ["Prompt-only injection","handoff onewriter",[0,0,0,0,1]],
 ["Isolated experiment, conditional integration in existing frame, one delivery slice","ALL",[0,0,0,1,3]],
 ["Conditional integration with additional local verifier layer","ALL",[0,0,0,2,4]],
 ["Immediate integration before evaluation","consumer paired negative handoff onewriter rollback offline externalhonesty",[0,0,0,1,2]],
 ["Independent service and writer","freeze heldout equalinfo consumer paired negative handoff rollback conditional externalhonesty",[1,1,1,3,5]],
 ["Research and integration without handoff","freeze heldout equalinfo consumer paired negative onewriter rollback conditional offline externalhonesty",[0,0,0,1,2]],
 ["Optimize after final test labels","equalinfo consumer paired negative handoff onewriter rollback conditional offline externalhonesty",[0,0,0,1,2]],
 ["Mandatory live external acceptance first","freeze heldout equalinfo consumer paired negative handoff onewriter rollback conditional externalhonesty",[0,0,1,2,4]],
 ["Conditional integration with separate proof-verification delivery stage","ALL",[0,0,0,2,3]]],delRequired);
 return {representation,inference,delivery,required:[repRequired,infRequired,delRequired],cost_names:["new_runtime_dependency","state_migration","mandatory_external_dependency","estimated_new_responsibility_units","estimated_mechanism_units"]};
}

function assess(parts,required,omit=null){
 const violations=[];
 for(let i=0;i<3;i++)for(const f of required[i])if(!parts[i].features.includes(f)&&omit!==`${i}:${f}`)violations.push(`${i}:${f}`);
 const costs=Array.from({length:5},(_,i)=>parts.reduce((s,p)=>s+p.cost[i],0));
 for(let i=0;i<3;i++)if(costs[i]>0&&omit!==`budget:${i}`)violations.push(`budget:${i}`);
 return {admissible:violations.length===0,violations,costs};
}

function compare(a,b,weights=[1,1,1,1,1]){
 return a.costs.reduce((s,x,i)=>s+x*weights[i],0)-b.costs.reduce((s,x,i)=>s+x*weights[i],0);
}

function run(){
 const x=designSpace(), rows=[];
 for(const a of x.representation)for(const b of x.inference)for(const c of x.delivery)rows.push({id:`${a.id}-${b.id}-${c.id}`,...assess([a,b,c],x.required)});
 const feasible=rows.filter(r=>r.admissible);
 const dominated=(a,b)=>a.costs.every((x,i)=>x<=b.costs[i])&&a.costs.some((x,i)=>x<b.costs[i]);
 const pareto=feasible.filter(a=>!feasible.some(b=>dominated(b,a)));
 const weights=[[1,1,1,1,1],[1,1,1,10,1],[1,1,1,1,10],[1,1,1,2,3],[1,1,1,3,2]];
 const sensitivity=weights.map(w=>{const s=feasible.slice().sort((a,b)=>compare(a,b,w));return {weights:w,best:s.filter(a=>compare(a,s[0],w)===0).map(a=>a.id)}});
 const selected=pareto.length===1?pareto[0]:null;if(!selected)throw Error("NO_UNIQUE_PARETO_CANDIDATE");
 const parts=selected.id.split("-").map((id,i)=>[x.representation,x.inference,x.delivery][i].find(p=>p.id===id));
 const negatives=[],clone=v=>JSON.parse(JSON.stringify(v));
 for(let i=0;i<3;i++)for(const f of x.required[i]){
  const m=clone(parts);m[i].features=m[i].features.filter(z=>z!==f);
  const a=assess(m,x.required),b=assess(m,x.required,`${i}:${f}`);
  negatives.push({id:`DROP_${i}_${f}`,expected:`${i}:${f}`,rejected:!a.admissible&&a.violations.includes(`${i}:${f}`),checker_lesion_survives:b.admissible});
 }
 for(let i=0;i<3;i++){const m=clone(parts);m[0].cost[i]=1;const a=assess(m,x.required),b=assess(m,x.required,`budget:${i}`);negatives.push({id:`BUDGET_${i}`,expected:`budget:${i}`,rejected:!a.admissible,checker_lesion_survives:b.admissible});}
 const counts={};for(const r of rows)for(const v of r.violations)counts[v]=(counts[v]??0)+1;
 return {x,rows,feasible:feasible.length,refuted:rows.length-feasible.length,pareto,selected,sensitivity,negatives,counts};
}
console.log(JSON.stringify(run(),null,2));
