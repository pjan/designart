var points = []
var pointz = []
var mult
var r1
var r2
var g1
var g2
var b1
var b2
var keys
var ChangeColor=0


function FXrandom(min, max) {
  return fxrand() * (max - min) + min;
}
function FXrandom2()
{
return fxrand()  
}
function FXrandom3() {
  return fxrand() * (0.0025 - 0.002) + 0.002;
}

keys = FXrandom(1, 15)
seed = FXrandom(1,1000)
function setup() {
  maindraw2()
  createCanvas(windowWidth, windowHeight)
  background(20)

  noiseSeed(seed)
  var density = 12
  var space = width / density
  
  for (var x = 0; x < width; x += space)
    {
      for (var y=0; y < height; y += space){
        var p= createVector(x + keys, y + keys) 
        points.push(p)
        
      }
    }
    for (var d = 0; d < width; d += space)
    {
      for (var b=0; b < height; b += space){
        var g= createVector(d + keys, b + keys) 
        pointz.push(g)
        
      }
    }
  shuffle (points, true)
  r1 = FXrandom(20, 255)
  r2 = FXrandom(20, 255)
  g1 = FXrandom(20, 255)
  g2 = FXrandom(20, 255)
  b1 = FXrandom(20, 255)
  b2 = FXrandom(20, 255)
  mult = FXrandom3()
  mult2 = 0.001
}
 

function draw() {
//maindraw2()
  noStroke()
  
  
  for (var i = 0; i <  points.length; i++){
      angleMode(RADIANS)
  noiseDetail(1,1)
    let ps=points[i]
    let pd=points[i].x +i*0.01
    let Brush=i*0.04
    var r = map(points[i].x, 0, width, r1, r2)
    var g = map(points[i].y, 0, height, g1, g2)
    var b = map(points[i].x, 0, width, b1, b2)
    var alpha = map(dist(width / 2, height / 2, points [i].x, points[i].y), 0, 270, 350, 0)
    var alpha2 = map(dist(width/2, height/2, points [i].x, points[i].y), 0, 400, 200, 0)
    
    fill(r,g,b, alpha)
    
    var angle = map(noise(points[i].x * mult, points[i].y * mult), 0, 100, 2700, 720)
    
    points[i].add(createVector(cos(angle)*PI, sin(angle)*PI))
    
    if (dist(width / 2, height / 2, points[i].x, points[i].y) < 270 ) {
    ellipse(points[i].x, points[i].y, Brush)
      ellipse(points[i].x+9, points[i].y+9, Brush*0.05)
    ellipse(pd, points[i].y, 0.001)
       fill(r-50,g-50,b, alpha)
      ellipse(points[i].x, points[i].y+1, 0.01)
      ellipse(points[i].x, points[i].y-3, 0.5)
      fill(r-150,g-150,b, alpha)
      ellipse(points[i].x, points[i].y+2, 0.5)
      ellipse(points[i].x, points[i].y-6, 1)

    }
 if (dist(width / 2, height / 2, points[i].x, points[i].y) > 270 )
   {
           fill(55,55,55, alpha2)
      ellipse(points[i].x, points[i].y+2, 0.5)
   }

    
              if(!onScreen(ps)) {
      points[i].x = random(width);
      points[i].y = random(height);
            r1=r1+1
        r2=r2+1
        g1=g1-1
        g2=g2-1
        b1=b1-2
        b2=b2-1
        ChangeColor=ChangeColor+0.01
              
            angle=angle-0.09
                if(ChangeColor>0.5)
          {
              r1 = FXrandom(20, 255)
  r2 = FXrandom(20, 255)
  g1 = FXrandom(20, 255)
  g2 = FXrandom(20, 255)
  b1 = FXrandom(20, 255)
  b2 = FXrandom(20, 255)
            ChangeColor=0
          }

    }
    
  }
  
}
function maindraw2()
{

  
  for (var i = 0; i <  pointz.length; i++){
    noiseDetail(3)
    angleMode(DEGREES)
    let pz = pointz[i]
    var rz = map(pointz[i].x, 0, width, r1-30, r2-30)
    var gz = map(pointz[i].y, 0, height, g1-30, g2-30)
    var bz = map(pointz[i].x, 0, width, b1-30, b2)-30
    var alpha2 = map(dist(width / 2, height / 2, pointz [i].x, pointz[i].y), 0, 400, 200, 0)
    fill(rz,gz,bz,alpha2)
    var angle2 = map(noise(pointz[i].x * mult2/2, pointz[i].y * mult2/2), 250, 15, 0, 720)
    

    pointz[i].add(createVector(sin(angle2)*7, cos(angle2)))
       
    if (dist(width / 2, height / 2, pointz[i].x, pointz[i].y) > 300 ) {
      
  ellipse(pointz[i].x, pointz[i].y, 1.4) 
        ellipse(pointz[i].x+3, pointz[i].y+3, 0.1) 

    }

          if(!onScreen(pz)) {
      pointz[i].x = random(width);
      pointz[i].y = random(height);
            
            angle2=angle2-0.0001
            

    }
      
    
  }
}
function onScreen(v) {
  return v.x >= 0 && v.x <= width && v.y >= 0 && v.y <= height;
}