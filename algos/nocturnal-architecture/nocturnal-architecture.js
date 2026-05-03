//**Generative art project for fxhash
//**Twitter: @hafernandezh97 - @rosbeldev

const title = "Nocturnal Architecture"
let canvasType;
const isLog = true;
let interval;
let space_;
let rez_;
let back;
setTitle(title);

let ink;
let array;

let seed,maxCanvas;
let seedN;

function setup()
{
  seed      = int(99999999 * fxrand());
  seedN     = int(99999999 * fxrand());
 
  restart();

  if(isLog)
  {
    console.log(`Title: ${title}`);
    console.log(`Generative art project for @fx_hash_`)
    console.log(`Authors (Twitter): @hafernandezh97 - @rosbeldev`)
    console.log(`Iteration Hash: ${fxhash}`);
    console.log(`<a href="${window.location+"?fxhash="+fxhash}">${fxhash}</a>`);
  }
  
}


function restart()
{

  randomSeed(seed);
  noiseSeed(seed);


  space_ = random(0.01,0.025);
  rez_   = random(0.1,0.6);
 
  
  canvasType = random([1,2,3]);
  canvasType = 2;

  if(canvasType == 1)
  {
    createCanvas(windowWidth,windowWidth);
    if(height > windowHeight){
      resizeCanvas(windowHeight, windowHeight)
    }
  }

  if(canvasType == 2)
  {
    createCanvas(windowWidth,(windowWidth/ 3) * 4);
    if(height > windowHeight){
      resizeCanvas((windowHeight / 4) * 3, windowHeight)
    }
  }

  if(canvasType == 3)
  {
    createCanvas(windowWidth,(windowWidth/ 6) * 4);
    if(height > windowHeight){
      resizeCanvas((windowHeight / 4) * 6, windowHeight)
    }
  }

  back  = [
    "#F5FFFA",
    "#EEE8AA",
    "#C8E6C9",
    "#FFC0CB",
    "#F8D9B9",
    "#DCDCDC",
    "#F5DEB3",
    "#BFEFFF",
    "#FFFFFF",
    "#E6E6FA",
    "#F4C2C2",
    "#FFB6C1",
    "#98FB98",
    "#F2ACB9",
    "#D9899E",
    "#BFB6AE",
    "#F2B4AE",
    "#F2D8D5"
  ];

  ink = random(["#2c2b2b","#000000","#654321","#ffffff","#0000FF","#FF0000","#800080"]);

 
  if( ink === "#ffffff"){
    back = random(["#36454F","#000000"])
  }

  if( ink === "#0000FF"){
    back = random(["#F5FFFA","#BFEFFF","#FFFFFF","#E6E6FA"])
  }

  if(ink === "#FF0000"){
    back = random(["#000000","#FFFFFF"])
  }

  if(ink === "#800080"){
    back = random(["#F5FFFA","#BFEFFF","#FFFFFF","#E6E6FA"])
  }


  if(ink !="#ffffff" && ink !="#0000FF" && ink != "#FF0000"  && ink != "#800080"){
    back = random(back);
  }

  



  



 
  maxCanvas = height;
  pixelDensity(3);
  noLoop();
  background(back);

  if(random() < .6)
  {
    push()
    noisePattern(ink,20)
    pop()

  }
  getPattern(150)


  
  moon(width *random(0.3,0.7),height*random(0.04,0.1),height * random(0.05,0.14))
  
  

  art()



  
  
  push()
  rectMode(CORNER)
  noFill();
  strokeWeight(height * 0.04);
  stroke(back);
  rect(0,0,width,height);
  pop()


 

  fxpreview();

  
  
  

}



// function build(pos,size)
// {
  
//   let x1 = pos.x;
//   let y1 = pos.y;
//   let x2 = pos.x + size.w;
//   let y2 = pos.y;
//   let x3 = pos.x + size.w;
//   let y3 = pos.y - size.h;
//   let x4 = pos.x;
//   let y4 = pos.y - size.h;

//   array = [ [x1,y1], [x2,y2], [x3,y3], [x4,y4]];


//   //--Cupula
//   let c = random([1,2,3])
//   push()
//   strokeWeight(height * 0.005)
//   fill(back)
//   rectMode(CENTER)


//   if(c == 1)
//   {
//     circle(x4 + size.w*.5,y4,size.w*.5)
//     random() < .5 ? circle(x4 + size.w*.5,y4,size.w*.3):null;
//     random() < .5 ? circle(x4 + size.w*.5,y4,size.w*.2):null;
//   }
//   if(c == 2)
//   {
//     square(x4 + size.w*.5,y4,size.w*.5)
//     random() < .5 ? square(x4 + size.w*.5,y4,size.w*.3):null;
//     random() < .5 ? square(x4 + size.w*.5,y4,size.w*.2):null;
//   }
//   if(c == 3)
//   {
//     push()
//     beginShape()
//     vertex(x4 + size.w*.2,y4)
//     vertex(x3 - size.w*.2,y4)
//     vertex(x4 + size.w*.5,y4 - size.w * 0.25)
//     endShape(CLOSE)

//     if(random() < .5)
//     {
//       beginShape()
//       vertex(x4 + size.w*.3,y4)
//       vertex(x3 - size.w*.3,y4)
//       vertex(x4 + size.w*.5,y4 - size.w * 0.15)
//       endShape(CLOSE)
//     }
//     pop()
  
//   }


//   if(random() <= .4)
//   {
//     beginShape()
//     vertex(x4 + size.w*.5,y4 - size.w * 0.5)
//     vertex(x4 + size.w*.5,y4 - size.w * 0.25)
//     endShape()

//     push()
//     random() < .5 ? circle(x4 + size.w*.5,y4 - size.w * 0.5,size.h * 0.02):square(x4 + size.w*.5,y4 - size.w * 0.5,size.h * 0.02)
//     pop()

//     if(random() < .5)
//     {
//     let d = dist(x4 + size.w*.5,y4 - size.w * 0.5,x4 + size.w*.5,y4 - size.w * 0.25)
//     beginShape()
//     vertex( (x4 + size.w*.5) - d/2 ,((y4 - size.w * 0.5) + (y4 - size.w * 0.25))/2)
//     vertex( (x4 + size.w*.5) + d/2 ,((y4 - size.w * 0.5) + (y4 - size.w * 0.25))/2)
//     endShape()
//     }
//   }

  

//   pop()


  
//   //--Cuerpo
//   push()
//   strokeWeight(height * 0.005)
//   fill(back);
//   beginShape()
//   vertex(x1,y1)
//   vertex(x2,y2)
//   vertex(x3,y3)
//   vertex(x4,y4)
//   endShape(CLOSE)
//   pop()

//   //--Patron interior
  
//   let pattern = random([1,2,3,4])

//   if(pattern == 1)
//   {
//     let n    = 50;
  
//     for(let i = 0; i < n; i++){
//       push()
//       strokeWeight(height * random(0.001,0.005))
//       beginShape()
//       if(random() < 0.8)
//       {
//         let v = random(y3,y2);
//         vertex(x2,v);
//         vertex(x4,v);
//       }
    
//       endShape()
//       pop()
//     }
//   }
//   if(pattern == 2){
//     let x = 0;
//     let y = 0;
//     let n = 160;
//     let sp = height * 0.006;
//     let si = height * 0.006;


//     for(let i = 0; i < n; i++){
//       for(let j = 0; j < n;j++){
//         if(isPolygon([x,y],array)){
//           rectMode(CENTER)
//           push()
//           stroke(height * 0.0006)
//           random() < .5 ? fill(0):fill(back);
//           random() < .7 ? square(x,y,si * random(0.5,1)):null;
//           pop()
//         }
//         x+=si +sp;
//       }
//       x = 0;
//         y += si + sp;
//     }
//   }

//   if(pattern == 3){
//     let n    = 15;
//     let x_ = x1;

//     for(let i = 0; i < n; i++){
//       push()
//       strokeWeight(height * 0.003)
//       beginShape()
//       if(random() < 0.8)
//       {
//         let v = random(x_,x_ + size.w)
//         vertex(v,y1);
//         vertex(v,y3);
//       }
//       endShape()
//       pop()
//     }
//   }

//   if(pattern == 4)
//   {
//     let n    = 20;
  
//     for(let i = 0; i < n; i++){
//       push()
//       strokeWeight(height * random(0.001,0.005))
//       beginShape()
//       if(random() < 0.8)
//       {
//         let v = random(y3,y2);
//         vertex(x2,v);
//         vertex(x4,v);
//       }
    
//       endShape()
//       pop()
//     }

//     n    = 15;
//     let x_ = x1;

//     for(let i = 0; i < n; i++){
//       push()
//       strokeWeight(height * 0.003)
//       beginShape()
//       if(random() < 0.8)
//       {
//         let v = random(x_,x_ + size.w)
//         vertex(v,y1);
//         vertex(v,y3);
//       }
//       endShape()
//       pop()
//     }
//   }

//   push()
//   strokeWeight(height * 0.005)
//   noFill();
//   beginShape()
//   vertex(x1,y1)
//   vertex(x2,y2)
//   vertex(x3,y3)
//   vertex(x4,y4)
//   endShape(CLOSE)
//   pop()

  
// }



function art()
{

  //--Capa 0
  const up0     = 0.65;
  const factor0 = 0.84;
  pos    = [-width *0.02,height* up0];
  x  = pos[0];

  for(let i = 0; i < 10; i++){
    pos   = [x, pos[1] ];
    alto  = height * random(0.2,0.6) * factor0;
    ancho = width * random(0.12,0.18) * factor0;
    build(pos,ancho,alto)
    x += ancho + width * random(0.01,0.043);
  }

  //--Capa 1
  const up1     = 0.7;
  const factor1 = 0.7;
  pos    = [-width *0.02,height* up1];
  x  = pos[0];

  for(let i = 0; i < 10; i++){
    pos   = [x, pos[1] + random(-height * 0.02,height * 0.02)];
    alto  = height * random(0.2,0.6) * factor1;
    ancho = width * random(0.12,0.18) * factor1;
    build(pos,ancho,alto)
    x += ancho + width * random(0.01,0.043);
  }

  //--Capa 2
  const up2 = 0.8;
  const factor2 = 0.6;
  pos    = [-width *0.01,height * up2];
  x  = pos[0];
 
  for(let i = 0; i < 10; i++){
    pos   = [x, pos[1] + random(-height * 0.02,height * 0.02)];
    alto  = height * random(0.2,0.6) * factor2;
    ancho = width * random(0.12,0.22) * factor2;
    build(pos,ancho,alto)
    x += ancho + width * random(0.01,0.03);
    
  }

   //--Capa 3
   const up3 = 0.85;
   const factor3 = 0.5;
   pos    = [-width *0.01,height * up3];
   x  = pos[0];
  
   for(let i = 0; i < 16; i++){
     pos   = [x, pos[1] + random(-height * 0.012,height * 0.012)];
     alto  = height * random(0.2,0.6) * factor3;
     ancho = width * random(0.12,0.18) * factor3;
     build(pos,ancho,alto)
     x += ancho + width * random(0.01,0.03);
     
   }

   //--Capa 4
   const up4 = 0.9;
   const factor4 = 0.35;
   pos    = [-width *0.01,height * up4];
   x  = pos[0];
  
   for(let i = 0; i < 16; i++){
     pos   = [x, pos[1] + random(-height * 0.012,height * 0.012)];
     alto  = height * random(0.2,0.6) * factor4;
     ancho = width * random(0.14,0.21) * factor4;
     build(pos,ancho,alto)
     x += ancho + width * random(0.01,0.03);
     
   }

   const up5 = 0.94;
   const factor5 = 0.35;
   pos    = [-width *0.01,height * up5];
   x  = pos[0];
  
   for(let i = 0; i < 16; i++){
     pos   = [x, pos[1] + random(-height * 0.012,height * 0.012)];
     alto  = height * random(0.2,0.6) * factor5;
     ancho = width * random(0.14,0.21) * factor5;
     build(pos,ancho,alto)
     x += ancho + width * random(0.01,0.03);
     
   }

   const up6 = 1;
   const factor6 = 0.3;
   pos    = [-width *0.01,height * up6];
   x  = pos[0];
  
   for(let i = 0; i < 16; i++){
     pos   = [x, pos[1] + random(-height * 0.012,height * 0.012)];
     alto  = height * random(0.2,0.6) * factor6;
     ancho = width * random(0.16,0.21) * factor6;
     build(pos,ancho,alto)
     x += ancho + width * random(0.01,0.03);
   }

   const up7 = 1;
   const factor7 = 0.28;
   pos    = [-width *0.01,height * up7];
   x  = pos[0];
  
   for(let i = 0; i < 16; i++){
     pos   = [x, pos[1]];
     alto  = height * random(0.2,0.6) * factor7;
     ancho = width * random(0.18,0.32) * factor7;
     build(pos,ancho,alto)
     x += ancho + width * random(0.01,0.03);
   }

   

   

   //Floor
   let number = 15;
   let posX   = 0;
   let posY   = height * .95;


   const circleFloor = (x,y,size)=>{
    for(let i = 0; i < 12; i++){
      push()
      stroke(ink)
      random() < .7 ? fill(back):fill([hexToRgb(ink).red,hexToRgb(ink).green,hexToRgb(ink).blue,200])
      strokeWeight(height * .003)
      circle(x,y,size)
      size -= height * 0.014;
      pop()
    }

   }

   if(random() < .5){

   for(let i = 0; i < number; i++){
    size = height * .2 * random(0.5,1);
    circleFloor(posX,posY,size)
    posX += size * .7;
   }

   number = 15;
   posX   = 0;
   posY   = height * .9;



   for(let i = 0; i < number; i++){
    size = height * .2 * random(0.5,1);
    circleFloor(posX,posY + random(-height * .05,height * .04),size)
    posX += size * .7;
   }

  }



}



function noisePattern(inkColor,alpha)
{
    let maxCanvas = height;
    let len    = maxCanvas * .05; // 0.05
    let res    = 1/(maxCanvas * rez_); //0.3
    let step  = maxCanvas * space_; //0.02
    let repeat = 100;
    let x = 0;
    let y = 0;

    inkColor = hexToRgb(inkColor);
    inkColor = [inkColor.red,inkColor.green,inkColor.blue, alpha]


    for(let i = 0; i < repeat; i++){
        for(let j = 0; j < repeat; j++){

            a = x;
            b = y;

            for(let k = 0;  k < 4; k++){
                let n = noise(a * res, b * res);
                let angle = n * TWO_PI;
                newX = sin(angle) * len +  a;
                newY = cos(angle) * len + b;
                stroke(inkColor)
                strokeWeight(maxCanvas * .002)
                line(a,b,newX,newY);
              
                
                a = newX;
                b = newY;
            }
            
            

            x+=step;
        }
        x = 0;
        y +=step;
    }
}



function midPoint(A,B)
{
  let x1 = A[0];
  let y1 = A[1];

  let x2 = B[0];
  let y2 = B[0];


 return { "x": (x1 + x2)/2, "y": (y1 + y2)/2 };


}



function isPolygon(point,polygon)
{
  
  point = { "x":point[0], "y":point[1] };
  
  const extremos = () =>{
    let valX = [];
    let valY = [];
    
    for(let i = 0; i < polygon.length; i++){
      valX.push(polygon[i][0]);
      valY.push(polygon[i][1]);
      
    }
    
    return { 
      "xMin": min(valX),
      "xMax": max(valX),
      "yMin": min(valY),
      "yMax": max(valY)
    }
  }
  
  
  let e = extremos();
  
  
  if(point.x < e.xMax && point.x > e.xMin && point.y < e.yMax && point.y > e.yMin){
    return true
  }
  else{return false}
  
  
  
  
  
}





function windowResized()
{
  clearInterval(interval)
  restart();
}


function keyPressed() {
  //--Salva la imagen en formato .PNG
  if (key === 's' || key === 'S') {
    saveCanvas(title, 'png');
  }

  
}



function getPattern(alpha)
{
  let x_init = 0;
  let y_init = 0;
  let s_init = height * .04;
  let move   = height * .05;
  let tp = random([1,2,3,4,5,6,7]);

 

  push()
  stroke([hexToRgb(ink).red,hexToRgb(ink).green,hexToRgb(ink).blue,alpha])

  if(tp === 1)
  {
    for(let i = 0; i < 30; i++){
      for(let j = 0; j < 30; j++){
        push()
        noFill()
        strokeWeight(height * 0.002)
        let s = s_init * random(0.5,1.5);
        let x = x_init + random(-move,move);
        let y = y_init+ random(-move,move);
        rectMode(CENTER);
        square(x,y,s);
        square(x,y,s * .8);
        square(x,y,s * .5);
        square(x,y,s * .2);
        rectMode(CORNER);
        x_init += s_init/2 + height * 0.05;
        pop()
      }
      x_init = 0;
      y_init += s_init/2 + height * 0.03;
    }
  }

  if(tp === 2)
  {
    for(let i = 0; i < 30; i++){
      for(let j = 0; j < 30; j++){
        push()
        noFill()
        strokeWeight(height * 0.002)
        let s = s_init * random(0.5,1.5);
        let x = x_init + random(-move,move);
        let y = y_init+ random(-move,move);
        circle(x,y,s);
        circle(x,y,s * .8);
        circle(x,y,s * .5);
        circle(x,y,s * .2);
        x_init += s_init/2 + height * 0.05;
        pop()
      }
      x_init = 0;
      y_init += s_init/2 + height * 0.03;
    }
  }


  if(tp === 3)
  {
    let x   = width * .5;
    let y   = height * .5;
    let s   = height * .04;
    let n   = 60;
    let inc = height * .02;

    for(let i = 0; i < n; i++){
      push()
      noFill()
      strokeWeight(height * .002);
      random() < .6 ? circle(x,y,s):null
      pop()
      s +=inc;
    }
  }

  if(tp === 4)
  {
    let x   = width * .5;
    let y   = height;
    let s   = height * .04;
    let n   = 100;
    let inc = height * .02;

    for(let i = 0; i < n; i++){
      push()
      noFill()
      strokeWeight(height * .002);
      random() < .6 ? circle(x,y,s):null
      pop()
      s +=inc;
    }
  }

  if(tp === 5)
  {
    let x    = width  *.1;
    let y    = 0
    let endX = 0;
    let endY = height *.1;
    let inc  = height *.02;
    let n    = 120;
  
    for(let i = 0; i < n; i++){
      push()
      random() < .6 ? line(x,y,endX,endY):null;
      x +=inc;
      endY += inc;
      pop()
     
    }
  }

  if(tp === 6)
  {
    let x    = width  *.9;
    let y    = 0;
    let endX = width;
    let endY = height *.1;

    let inc  = height *.02;
    let n    = 160;
  
    for(let i = 0; i < n; i++){
      push()
      random() < .6 ? line(x,y,endX,endY):null;
      x -=inc;
      endY += inc;
      pop()
     
    }
  }

  

  pop()


}



function moon(x,y,r)
{
  r *= 0.1;
  let points = [];
  let x_init = x + r/2;
  push()
  stroke(ink)
  strokeWeight(height * .003)
  fill(back)
  beginShape()

  const numPoints = 130;
  const angleStep = TWO_PI / numPoints;
  
  for(let i = 0; i <= numPoints ; i++){
    let angle = i * angleStep;
    x = x + cos(angle) * r
    y = y + sin(angle) * r 
    vertex(x, y);
    points.push([x,y]);
  }
  endShape(CLOSE)


  let type = random([1,2,3])


  if(type === 1)
  {
    //--Dibujar lineas verticales
    for(let i = 6; i < numPoints/2 - 6; i++){
      strokeWeight(height * random(.002,0.0031))
      beginShape()
      vertex(points[i][0],points[i][1]);
      vertex(x_init + random(-height*.03,height*.03),points[i][1])
      endShape()
    }
  }

  if(type === 2)
  {
    //---Lineas Horizontales
    let cuartoSup = [];
    let cuartoInf = [];

    for(let i = 0; i <numPoints/4; i++){
      cuartoSup.push([points[i][0],points[i][1]]);
    }

    for(let i = int((numPoints/4)); i < numPoints/2; i++){
      //console.log([points[i][0],points[i][1]])
      cuartoInf.push([points[i][0],points[i][1]])
    }

    cuartoInf.reverse();

    for(let i = 0; i < (numPoints/4); i++){
      strokeWeight(height * random(.002,0.0031))
      beginShape()
      vertex(cuartoSup[i][0],cuartoSup[i][1]);
      if(i > (numPoints/4) - 10){
        vertex(cuartoInf[i][0],cuartoInf[i][1]);
      }
      else
      {
        vertex(cuartoInf[i][0],cuartoInf[i][1] + random(0,-height*.12));
      }
      endShape()
    }

  }

  if(type === 3)
  {
    //--Dibujar lineas verticales
    for(let i = 6; i < numPoints/2 - 6; i++){
      strokeWeight(height * random(.002,0.0031))
      beginShape()
      vertex(points[i][0],points[i][1]);
      vertex(x_init + random(-height*.03,height*.03),points[i][1])
      endShape()
    }

    //---Lineas Horizontales
    let cuartoSup = [];
    let cuartoInf = [];

    for(let i = 0; i <numPoints/4; i++){
      cuartoSup.push([points[i][0],points[i][1]]);
    }

    for(let i = int((numPoints/4)); i < numPoints/2; i++){
      //console.log([points[i][0],points[i][1]])
      cuartoInf.push([points[i][0],points[i][1]])
    }

    cuartoInf.reverse();

    for(let i = 0; i < (numPoints/4); i++){
      strokeWeight(height * random(.002,0.0031))
      beginShape()
      vertex(cuartoSup[i][0],cuartoSup[i][1]);
      if(i > (numPoints/4) - 10){
        vertex(cuartoInf[i][0],cuartoInf[i][1]);
      }
      else
      {
        vertex(cuartoInf[i][0],cuartoInf[i][1] + random(0,-height*.12));
      }
      endShape()
    }


  }
  

  


  
 

  pop()
}


























