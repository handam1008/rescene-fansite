// 16x16 픽셀 캐릭터: 기본 몸 + 멤버별 덧칠
const W=16;
const base=[
"................",
"................",
".....######.....",
"...##......##...",
"..#..........#..",
"..#..........#..",
".#............#.",
".#............#.",
".#............#.",
".#............#.",
"..#..........#..",
"...##......##...",
"....#......#....",
"....#......#....",
"....##.##.##....",
"................"];
const M=[
 {n:"원이 · 거제",c:"#b9a3f0",o:"#5b3f9e",
  add:[[5,1,"S"],[6,1,"S"],[7,0,"S"],[6,0,"S"],[5,0,"S"],[13,12,"T"],[14,12,"T"],[14,11,"T"],[15,10,"F"]],eyes:"cat"},
 {n:"리트 (리브)",c:"#f5a3c4",o:"#a8406c",
  add:[[6,1,"H"],[7,1,"H"],[8,1,"H"],[9,1,"H"],[7,2,"H"],[8,2,"H"],[6,0,"H"],[9,0,"H"],[0,5,"E"],[0,6,"E"],[0,7,"E"],[0,8,"E"],[15,5,"E"],[15,6,"E"],[15,7,"E"],[15,8,"E"]],eyes:"round"},
 {n:"메트 (메이)",c:"#9fe0c0",o:"#2f7d5a",
  add:[[9,1,"L"],[10,0,"L"],[11,0,"L"],[12,1,"L"],[10,1,"W"],[11,1,"Y"]],eyes:"open"},
 {n:"미나미 · 일본",c:"#9fd3f5",o:"#2f6f9e",
  add:[[1,2,"B"],[2,2,"B"],[1,3,"B"],[2,3,"B"],[13,2,"B"],[14,2,"B"],[13,3,"B"],[14,3,"B"],[6,12,"K"],[7,12,"K"],[8,12,"K"],[9,12,"K"],[7,13,"K"],[8,13,"K"]],eyes:"round"},
 {n:"제나 · 공주",c:"#ffd59e",o:"#a86a1c",
  add:[[6,1,"G"],[7,0,"G"],[8,1,"G"],[9,0,"G"],[10,1,"G"],[7,1,"G"],[9,1,"G"],[8,0,"R"]],eyes:"star"},
];
const pal={S:"#fbe3ff",T:"#b9a3f0",F:"#8fe3e8",H:"#ff7fb0",E:"#f5a3c4",L:"#4fbf86",W:"#ffffff",Y:"#ffd84a",B:"#5fb0e6",K:"#ffb7d0",G:"#f2c230",R:"#ff5a8a"};
function draw(m,smile){
  const px=[];
  base.forEach((row,y)=>[...row].forEach((ch,x)=>{
    if(ch==="#")px.push([x,y,m.o]);
  }));
  // 몸 채우기
  base.forEach((row,y)=>{const a=row.indexOf("#"),b=row.lastIndexOf("#");for(let x=a+1;x<b;x++)if(row[x]===".")px.push([x,y,m.c]);});
  const eye=m.o;
  const E={
   cat: smile?[[5,7],[6,6],[7,7],[9,7],[10,6],[11,7]]:[[5,6],[6,7],[7,7],[9,7],[10,7],[11,6]],
   round:[[6,6],[6,7],[10,6],[10,7]],
   open:[[6,6],[6,7],[10,6],[10,7]],
   star:[[6,6],[5,7],[6,7],[7,7],[10,6],[9,7],[10,7],[11,7]],
  }[m.eyes];
  E.forEach(([x,y])=>px.push([x,y,eye]));
  px.push([4,8,"#ff9bb8"],[12,8,"#ff9bb8"]);
  const mouth= smile?[[7,9],[8,9],[9,9],[8,10],[6,8],[10,8]]:(m.eyes==="cat"?[[8,9]]:[[7,9],[8,10],[9,9]]);
  mouth.forEach(([x,y])=>px.push([x,y,smile?"#d9466f":eye]));
  m.add.forEach(([x,y,k])=>px.push([x,y,pal[k]]));
  return `<svg viewBox="0 0 16 16" width="128" height="128" shape-rendering="crispEdges">${px.map(([x,y,c])=>`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`).join("")}</svg>`;
}
const cards=M.map(m=>`<div class="card"><div class="lcd">${draw(m,false)}${draw(m,true)}</div><p>${m.n}</p></div>`).join("");
require("fs").writeFileSync("pixel-draft.html",`<!doctype html><meta charset="utf-8"><style>body{font-family:sans-serif;background:#f6f1ff;padding:24px;margin:0}h1{font-size:20px;margin:0 0 4px}.sub{color:#777;font-size:13px;margin:0 0 16px}.grid{display:flex;gap:14px;flex-wrap:wrap}.card{background:#fff;border-radius:22px;padding:14px;box-shadow:0 2px 8px #0001;text-align:center}.lcd{background:#e8f1d8;border:6px solid #cfc3ea;border-radius:14px;padding:6px;display:flex;gap:4px}.card p{margin:8px 0 0;font-size:13px;font-weight:bold}</style><h1>리센느 다마고치 · 픽셀 시안 (16×16)</h1><p class="sub">왼쪽 기본 / 오른쪽 웃음</p><div class="grid">${cards}</div>`);
