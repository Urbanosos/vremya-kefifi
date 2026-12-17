// Download Poly Haven 1k diffuse JPGs to tools/node_modules/.house first.
const fs=require('fs'),{execFileSync}=require('child_process');
const dir='tools/node_modules/.house/';
const sources={boards:'wood_floor',floor:'herringbone_parquet',oak:'oak_veneer_01',wall:'white_plaster_02',tile:'marble_tiles',stone:'marble_01',cloth:'denim_fabric_04',damask:'quatrefoil_jacquard_fabric'};
const data={};
for(const [key,name] of Object.entries(sources)){
 const file=dir+key+'-packed.jpg';
 execFileSync('sips',['-Z',key==='floor'?'1024':'512','-s','formatOptions','87',dir+name+'.jpg','--out',file]);
 data[key]='data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64');
}
fs.writeFileSync('assets/interior/maps.js','window.InteriorMaps='+JSON.stringify(data)+';\n');
fs.writeFileSync('assets/interior/README.md','# [Poly Haven, CC0](https://polyhaven.com/license)\n\n'+Object.entries(sources).map(([k,v])=>'- '+k+' — ['+v+'](https://polyhaven.com/a/'+v+')').join('\n')+'\n');
