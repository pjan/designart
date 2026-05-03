// xxx by Haxen Fan 202207
// p5.disableFriendlyErrors = true;

//colorModeName 

const winRatio = 0.72;
let cn,cnv, wid, hei
let main_wid, main_hei = 2000
let main
const palette1 = [    
  { name: "red" , color: [0,93,86] },
  { name: "black" , color: [0,0,0,0.76] },
  { name: "blue" , color: [244,100,100] },
  { name: "green" , color: [130,92,57] },
  { name: "gray" , color: [51, 51, 63] },
  { name: "purple" , color: [270,97,58] },
];
const palette2 = [     
  { name: "b1" , color: [9,20,18,0.96] },
  { name: "b2" , color: [242,16,13,0.96] },
  { name: "b3" , color: [87,15,14,0.96] },
  { name: "b4" , color: [270,19,12,0.96] },
];
const backgroundClr = [   
  { name: "b2" , color: [65,4,88] }
];
const cclr1 = palette1[Math.floor(fxrand() * palette1.length)];
const cclr2 = palette2[Math.floor(fxrand() * palette2.length)]; 
const bclr = backgroundClr[Math.floor(fxrand() * backgroundClr.length)];;
let pointsMain = [];
let pos;
let ranSeed,roSeed,ranLineSeed,ranQuadSeed,rangeLineTimes,ranColorSeed;
let rx1,ry1,rx2,ry2;
let lengthLimit = (fxrand()*5+1)*20+80;
let pointNum = Math.floor(fxrand()*7+2)*20+200;
let lLimit0 = 1;
let pNum0 = 1;
let nNum = Math.floor(fxrand()*5+1)+4;
let roProb = 0.75;
let roRatio = Math.floor(fxrand()*20)+3;
let ang = [];
let selAng,selAngSeedX0,selAngSeedY0,selAngSeedX1,selAngSeedY1;
let freqSeedX,freqSeedY,modFreqX,modFreqY,ampX,ampY,phaX,phaY;
let ampXSeed =(fxrand()*4+2.5);
let ampYSeed = (fxrand()*3+3);
let ranlineRatio = [0.88,0.76,0.56,0.44,0.28,0.12];
let ranquadRatio = [0.8,0.6];
let rot;
function setup() {
  canvasSetup();
  pos = createVector(main.width/2,main.height/2);
  ranSeed = random();
  roSeed = random();
  ranColorSeed = random();
  ranLineSeed = random();
  ranQuadSeed = random();
  rangeLineTimes = int(random(5,20));
  rot = (roSeed>roProb)? "unstable":"stable" ;
  rx1 = random(-rangeLineTimes,rangeLineTimes);
  ry1 = random(-rangeLineTimes,rangeLineTimes);
  rx2 = random(-rangeLineTimes,rangeLineTimes);
  ry2 = random(-rangeLineTimes,rangeLineTimes);
  freqSeedX =pow(chanceDice([2,3,4,10,1]),Math.floor(random(5)));
  freqSeedY =pow(chanceDice([2,4,5,1]),Math.floor(random(6)));
  modFreqX = random(10,1000);
  modFreqY = random(10,2000);
  phaX = int(random(1,5000));
  phaY = int(random(1,5000));
  ampX = main.width/ampXSeed;
  ampY = main.height/ampYSeed;
  selAngSeedX0 = Math.floor(fxrand()*2);
  selAngSeedY0 = Math.floor(fxrand()*2);
  selAngSeedX1 = Math.floor(fxrand()*6);
  selAngSeedY1 = Math.floor(fxrand()*6);
  if(selAngSeedX1 ==4 && selAngSeedY1==4) freqSeedY = 1;
  if(selAngSeedX1 ==4 && selAngSeedY1==5) freqSeedX = 1;
}

function draw() {   
  if(lLimit0 < lengthLimit ){
    let l = map(lLimit0,1,lengthLimit,0.01,1)*1;
    l = easeInOutQuad(l);
    let p = map(pNum0,0.1,pointNum,0.01,1)*1;
    p = easeInOutExpo(p);
    main.background(backgroundClr[0].color); 
    drawingSystem(pointsMain,p*pointNum,l*lengthLimit,roSeed);
    image(main,0,0,width,height);
    lLimit0+=1;
    pNum0+=7;
  }else{
    noLoop();
    fxpreview();
    console.log(
      "freqSeedX: " +freqSeedX,
      "/freqSeedY: "+freqSeedY,
      "/Original AngleX: "+ang[selAngSeedX0].name,
      "/Original AngleY: "+ang[selAngSeedY0].name,
      "/Multiply AngleX: "+ang[selAngSeedX1].name,
      "/Multiply AngleY: "+ang[selAngSeedY1].name,
      "/System: "+calLine(ranLineSeed),
      "/Framing: "+calFraming(ranQuadSeed),
      "/rotate: " + rot
    );
  }
}

function createPoints(points,num){
  for(let i=0;i<num;i++){
    var angle = map(i,0,num,0,TAU);
    let x,y;
    var x0 = (calAng( selAngSeedX0, (angle+phaX)*freqSeedX ).value) *ampX;
    var y0 = (calAng( selAngSeedY0, (angle+phaY)*freqSeedY ).value) *ampY;
    let x1 = ((angle)*modFreqX);
    let y1 = ((angle)*modFreqY);
    x = x0 * calAng(selAngSeedX1, x1, y0 ).value;
    y = y0 * calAng(selAngSeedY1, y1, x0 ).value ;
    points[i] = createVector(x,y);
  }
}

function drawingSystem(points,num,limit,ro){
  main.push();
    main.translate(pos.x,pos.y);
    createPoints(points,num);
    drawQuad(points,num,limit,ro,cclr1.color);
    drawLine(points,num,limit,ro,cclr2.color);
  main.pop();
}

function drawLine(g,num,limit,ro,color){
  let dis;
  let a;
  for(let i=0;i<num;i++){
    let angle = map(i,0,pointNum,0,TAU);
    if(ro>roProb){
      main.rotate(sin(angle)*cos(a+i)/roRatio);
      }
    for(let o=0;o<i;o++){
      dis = g[i].dist(g[o]);
      a = pow(1/ (dis/limit + 1 ),5)*2;
      if(dis < limit ){
        main.noFill();
        main.strokeWeight(a*4);
        main.stroke(color[0],color[1]-a*o,color[2]-a*o*1.5,color[3]);
        main.line(g[i].x,g[i].y,
              g[o].x,g[o].y);
        for(let n=0;n<nNum;n++){
          main.strokeWeight( a*(n/nNum)*2.5 );
          if(ranLineSeed>ranlineRatio[0]){
            main.line(g[i].x*a/2*pow(a,n),g[i].y,
                g[o].x*a/2*pow(a,n),g[o].y);
          }else if(ranLineSeed>ranlineRatio[1]&&ranLineSeed<=ranlineRatio[0]){
            main.line(g[i].x*a*1/pow(n,a),g[i].y,
                g[o].x*a*1/pow(n,a),g[o].y);
          }else if(ranLineSeed>ranlineRatio[2]&&ranLineSeed<=ranlineRatio[1]){
            main.strokeWeight( a*(n/nNum)*4 );
            main.line(g[i].x,g[i].y+a/pow(a,n),  
                g[o].x,g[o].y+a/pow(a,n));
          }else if(ranLineSeed>ranlineRatio[3]&&ranLineSeed<=ranlineRatio[2]){ 
            main.strokeWeight(a*(n/nNum)*3);
            main.line(g[i].x*(pow(sqrt(dis) *n/nNum,a)),g[i].y,
                g[o].x*(pow(sqrt(dis) *n/nNum,a)),g[o].y);
          }else if(ranLineSeed>ranlineRatio[4]&&ranLineSeed<=ranlineRatio[3]){ 
            main.line(g[i].x*a*(pow(1/a,sin(a/n))),g[i].y,
                g[o].x*a*(pow(1/a,a/n)),g[o].y) ;
          }else if(ranLineSeed>ranlineRatio[5]&&ranLineSeed<=ranlineRatio[4]){
            main.line(g[i].x*(sqrt(a)),g[i].y/a*pow(a,n) ,  
                g[o].x*(sqrt(a)),g[o].y/a*pow(a,n) );
          }
          else{
            main.strokeWeight(a*n/nNum*2);
            main.stroke(color[0],color[1]-a*14*o/num,color[2]-a*20*o/num,color[3]);
            main.line(g[i].x+n/nNum*rx1,g[i].y+n/nNum*ry1,
                g[o].x+n/nNum*rx2,g[o].y+n/nNum*ry2);
         }
        }
      }
    }
  }
}
function drawQuad(g,num,limit,ro,color){
  main.push();
  let dis;
  let a;
  for(let i=0;i<num;i++){
    let angle = map(i,0,pointNum,0,TAU);
    if(ro>roProb){
      main.rotate(sin(angle)*cos(a+i)/roRatio);
    }
    for(let o=0;o<i;o++){
      dis = g[i].dist(g[o]);
      a = pow(1/ (dis/limit + 1 ),4)*2;
      if(dis<limit){
        main.noFill();
        main.stroke(color[0],color[1],color[2]);
        if(ranQuadSeed>ranquadRatio[0]){
          main.push();
          main.strokeWeight(a);
          main.quad(g[i].x,g[i].y,
              g[o].x,0,
              g[o].x,g[o].y,
              0,g[o].y);
          main.pop();
        }else if(ranQuadSeed>=ranquadRatio[1] && ranQuadSeed<ranquadRatio[0]){
          main.push();
          main.strokeWeight(a);
          main.quad(g[i].x,g[i].y,
              0,g[i].y,
              g[o].x,g[o].y,
              g[o].x,0);
          main.pop();
        }else{
          main.strokeWeight(a*3);
          main.quad(g[i].x,g[i].y,
            g[i].x,g[o].y,
            g[o].x,g[o].y,
            g[o].x,g[i].y);
        }
      }
    }
  }
  main.pop();
}

function chanceDice(dicer){
  let totaldice=0;
  let dicearray=[];
  for(var i=0;i<dicer.length;i++){
    totaldice+=dicer[i];
    for(var j=0;j<dicer[i];j++){
      dicearray.push(dicer[i]);
    }
  }
  diceresult=dicearray[Math.floor(fxrand()*totaldice)];
  return diceresult;
}

function calFraming(ran){
  let ranQuadMode;
  if(ran>ranquadRatio[0]) ranQuadMode = "Horizon";
  else if(ran>ranquadRatio[1]&&ran<=ranquadRatio[0]) ranQuadMode ="Vertical";
  else ranQuadMode = "Framing";
  return ranQuadMode;
}
function calLine(ran){
  let ranLineMode;
  if(ran>ranlineRatio[0]) ranLineMode = "Convergent";
  else if(ran>ranlineRatio[1]&&ran<=ranlineRatio[0]) ranLineMode = "Gap";
  else if(ran>ranlineRatio[2]&&ran<=ranlineRatio[1]) ranLineMode = "Fallen";
  else if(ran>ranlineRatio[3]&& ran<=ranlineRatio[2]) ranLineMode = "Scattering";
  else if(ran>ranlineRatio[4]&& ran<=ranlineRatio[3]) ranLineMode = "Vertical";
  else if(ran>ranlineRatio[5]&& ran<=ranlineRatio[4]) ranLineMode = "Horizon";
  else ranLineMode = "Stacking";
  return ranLineMode;
}
function calAng(n,a,b){
  ang = 
  [ {name:"sin",value:sin(a)},
    {name:"cos",value:cos(a)},
    {name:"tan",value:tan(a)},
    {name:"tan_2",value:tan(a/b)},
    {name:"atan",value:atan(a)},
    {name:"atan2",value:atan2(a,b)},
  ];
  selAng = ang[n];
  return selAng;
}
function easeInOutExpo(x){
  return x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? pow(2, 20 * x - 10) / 2
    : (2 - pow(2, -20 * x + 10)) / 2;
}
function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function canvasSetup(){

  const seed = Math.floor(fxrand() * 1e9);
  randomSeed(seed); 
  noiseSeed(seed);
  cnv = (window.innerWidth < window.innerHeight * winRatio) ? (window.innerWidth / winRatio) : window.innerHeight;
  wid = cnv * winRatio;
  hei = cnv;
  cn = createCanvas(wid, hei);
  cn.id('haxen');
  main_wid = main_hei *winRatio
  main = createGraphics(main_wid,main_hei)
  pixelDensity(4);
  main.pixelDensity(2);
  colorMode(HSB, 360, 100, 100);
  main.colorMode(HSB, 360, 100, 100);
  rectMode(CENTER);
}

function keyPressed() {
  if (key === "p" || key === "P") {
    noLoop();
  }
  if (key === "s" || key === "S") {
    noLoop();
    saveCanvas("α_"+ fxhash, "png");
  }
}