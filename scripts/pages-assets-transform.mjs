import ts from 'typescript';
/** Relocate actual URL literals, never shader/code strings containing a URL. */
export function relocateAssetLiterals(code,base){
  if(base==='/')return code;
  const source=ts.createSourceFile('module.ts',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS),edits=[];
  function visit(node){
    if((ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)||node.kind===ts.SyntaxKind.TemplateHead)&&/^\/(assets|reference)\//.test(node.text)){
      const start=node.getStart(source)+1;
      if(code[start]==='/')edits.push(start);
    }
    ts.forEachChild(node,visit);
  }
  visit(source);if(!edits.length)return code;
  const parts=[];let cursor=0;
  for(const start of edits.sort((a,b)=>a-b)){parts.push(code.slice(cursor,start),base);cursor=start+1;}
  parts.push(code.slice(cursor));return parts.join('');
}
