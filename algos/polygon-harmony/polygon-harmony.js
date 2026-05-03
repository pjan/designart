//**Generative art project for fxhash
//**Twitter: @rosbeldev

const title = "Polygons in Harmony";
setTitle(title);
let canvasType;
let seed,maxCanvas;
let ink;


function setup()
{
  seed      = int(99999999 * fxrand());
  restart();
}



function restart()
{

  randomSeed(seed);
  noiseSeed(seed);

  canvasType = 1;

  if(canvasType == 1)
  {
    createCanvas(windowWidth,(windowWidth/ 3) * 4);
    if(height > windowHeight){
      resizeCanvas((windowHeight / 4) * 3, windowHeight)
    }
  }


  let b = [
    "#F5DEB3",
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
    "#ffffff"
  ];
  
  pixelDensity(6)


  b = random(b)
  background(b)

  

  ink = ['#000080','#006400','#8B0000','#654321',"#000000","#222",
  "#5f0f40","#9a031e","#0f4c5c"];
  ink = random(ink);
  stroke(ink)

  let theme = random([1,2,3,4]);

  if( theme == 1 )
  {
    let margin = height * 0.08;
    let posX   = margin;
    let posY   = margin;
    size   = 0.11; //0.11
    let space  = height * 0.01;
    let nx = 5;
    let ny = 7;
  
  
    for(let i = 0; i < ny; i++){
      for(let j = 0; j < nx; j++){
        random() < .7 ? makeSquare([posX,posY],size):null;
        posX += size *height + space;
      }
      posX = margin;
      posY += size*height + space;
    }
  }

  if(theme == 2)
  {
    let marginX = height * 0.063;
    let marginY = height * 0.06;
    let posX   = marginX;
    let posY   = marginY;
    size   = 0.07; //0.11
    let space  = height * 0.01;
    let nx = 8;
    let ny = 11;
  
  
    for(let i = 0; i < ny; i++){
      for(let j = 0; j < nx; j++){
        random() < 0.7 ? makeSquare([posX,posY],size):null;
        posX += size *height + space;
      }
      posX = marginX;
      posY += size*height + space;
    }
  }

  if(theme == 3)
  {
    let marginX = height * 0.08;
    let marginY = height * 0.05;
    let posX   = marginX;
    let posY   = marginY;
    size   = 0.14; //0.11
    let space  = height * 0.01;
    let nx = 4;
    let ny = 6;
  
  
    for(let i = 0; i < ny; i++){
      for(let j = 0; j < nx; j++){
        random() < .8 ? makeSquare([posX,posY],size):null;
        posX += size *height + space;
      }
      posX = marginX;
      posY += size*height + space;
    }
  }

  if(theme == 4)
  {
    let marginX = height * 0.08;
    let marginY = height * 0.05;
    let posX   = marginX;
    let posY   = marginY;
    size   = 0.05; //0.11
    let space  = height * 0.01;
    let nx = 10;
    let ny = 15;
  
  
    for(let i = 0; i < ny; i++){
      for(let j = 0; j < nx; j++){
        random() < .6 ? makeSquare([posX,posY],size):null;
        posX += size *height + space;
      }
      posX = marginX;
      posY += size*height + space;
    }
  }

  

 





  push()
  noFill()
  rect(width*0.05,height*0.03,width*0.9, height*0.93)
  rect(width*0.06,height*0.036,width*0.88, height*0.916)
  pop()



  fxpreview();


  
}


function makeSquare(pos,size)
{
  
  let x     = pos[0];
  let y     = pos[1];
  size  = height * size;
  
  let v1 = [x,y];
  let v2 = [x + size,y];
  let v3 = [x,y + size];
  let v4 = [x + size, y + size];
  
  
  //--Cuadrado exterior
  push()
  beginShape()
  noFill()
  vertex(v1[0],v1[1])
  vertex(v2[0],v2[1])
  vertex(v4[0],v4[1])
  vertex(v3[0],v3[1])
  endShape(CLOSE)
  pop()

  let type = random([1,2,3,4])
  //type = 4;


  if(type == 1)
  {
    if(random() < .5)
    {
      //--Triangulo inferior
      push()
      random() < .7 ? fill(ink):noFill();
      beginShape()
      vertex(v1[0],v1[1]);
      vertex(v4[0],v4[1]);
      vertex(v3[0],v3[1])
      endShape()
      pop()
    }
    else{
      //--Triangulo superior
      push()
      random() < .7 ? fill(ink):noFill();
      beginShape()
      vertex(v1[0],v1[1]);
      vertex(v4[0],v4[1]);
      vertex(v2[0],v2[1])
      endShape()
      pop()
    }
  }



  if(type == 2)
  {

    push();
    beginShape();
    vertex(v1[0],v1[1]);
    vertex(v4[0],v4[1]);
    endShape();


    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.9);
      vertex(v4[0] - size *.9,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.8);
      vertex(v4[0] - size *.8,v4[1]);
      endShape()
    }
    
    if( random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.7);
      vertex(v4[0] - size *.7,v4[1]);
      endShape()
    }

    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.6);
      vertex(v4[0] - size *.6,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      noFill()
      vertex(v1[0],v1[1] + size*.5);
      vertex(v4[0] - size *.5,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.4);
      vertex(v4[0] - size *.4,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.3);
      vertex(v4[0] - size *.3,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.2);
      vertex(v4[0] - size *.2,v4[1]);
      endShape()
    }
    
    if(random() < .7)
    {
      beginShape()
      vertex(v1[0],v1[1] + size*.1);
      vertex(v4[0] - size *.1,v4[1]);
      endShape()
    }

    pop();

 }


 if(type == 3)
 {
 
  let r = 1

  for(let i= 0; i <10; i++){ //20
    push()
    if(random() < .5){
      beginShape();
      vertex(v1[0],v1[1] + size *r)
      vertex(v2[0],v2[1] + size *r)
      endShape()
    }
    r = r - .1 //0.05
    pop()
  }

  
 }

 if( type == 4)
 {
   push()
   beginShape()
   random() < .5 ? fill(ink):noFill();
   vertex(v1[0],v1[1])
   vertex(v2[0],v2[1])
   vertex(v4[0],v4[1])
   vertex(v3[0],v3[1])
   endShape(CLOSE)
   pop()


   push()
   rectMode(CENTER)
   random() < .5 ? fill(ink):noFill();
   if(random() < .5){
    circle(v1[0] + size*.5,v1[1] + size*.5,size* random(0.3,0.8))
    circle(v1[0] + size*.5,v1[1] + size*.5,size * random(0.3,0.8))
    circle(v1[0] + size*.5,v1[1] + size*.5,size * random(0.3,0.8))
   }
   else{
    square(v1[0] + size*.5,v1[1] + size*.5,size * random(0.3,0.8))
    square(v1[0] + size*.5,v1[1] + size*.5,size * random(0.3,0.8))
    square(v1[0] + size*.5,v1[1] + size*.5,size * random(0.3,0.8))
   }
   
   rectMode(CORNER)
   pop()

 }


}


function windowResized()
{
  restart();
}






function keyPressed() {
 
  key === 's' || key === 'S' ? saveCanvas(title,"png"):null;
  

}




























