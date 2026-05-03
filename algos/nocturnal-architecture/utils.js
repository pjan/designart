function interpolateLine(p1,p2,n,rand,isCurve){
    let t = 1/(n+1);
    let x;
    let y;
    let points = [];
    points.push(p1);
    if(isCurve){
      points.push(p1);
    }
    for(let i=1;i<=n;i++){
      x=lerp(p1[0],p2[0],t*i)+random(rand[0],rand[1]);
      y=lerp(p1[1],p2[1],t*i);
      
      points.push([x,y]);
    }
    points.push(p2);
    if(isCurve){
      points.push(p2);
    }
    return points;
}
  
function interpolateCurve(points,n){
    let pto = [];
    let t = 1/(n+1)
    for(let i=0;i<points.length-3;i++){
      for(let j=0;j<=n;j++){
        let x = curvePoint(points[i][0],points[i+1][0],points[i+2][0],points[i+3][0],j*t)
        let y = curvePoint(points[i][1],points[i+1][1],points[i+2][1],points[i+3][1],j*t)
        pto.push([x,y])
        
      }
      
    }
    pto.push([points[points.length-1][0],points[points.length-1][1]]);
    return pto;
}

function drawPoint(pto,col,size){
    push()
    fill(col);
    for(let i=0;i<pto.length;i++){
      ellipse(pto[i][0],pto[i][1],size,size)
    }
    pop()
}
  
function drawCurve(pto,stroke){
    push()
    
    strokeWeight(stroke);
    beginShape()
    noFill()
    for(let i=0;i<pto.length;i++){
      curveVertex(pto[i][0],pto[i][1]);
    }
    endShape()
    pop()
}

function drawCurve_close(pto,col,stroke){
    push()
    strokeWeight(stroke);
    beginShape()
    fill(col)
    for(let i=0;i<pto.length;i++){
      curveVertex(pto[i][0],pto[i][1]);
    }
    endShape()
    pop()
}

function draw_rect(ptos,relleno,col,grosor){
    push()
    stroke(col);
    fill(relleno);
    strokeWeight(grosor);

    beginShape()
    for(let i=0;i<ptos.length;i++){  
      vertex(ptos[i][0],ptos[i][1]);
    }
    endShape(CLOSE)  
    pop()

}

function draw_line(ptos,col,grosor){
  push()
    stroke(col);
    strokeWeight(grosor);

    beginShape()
    for(let i=0;i<ptos.length;i++){  
      vertex(ptos[i][0],ptos[i][1]);
    }
    endShape()  
    pop()  
}
function rotate_array(eje,array,rot){
    let out = [];
    let x_rel;
    let y_rel;

    let newX;
    let newY;


    for(let i=0;i<array.length;i++){
        x_rel = array[i][0]-eje[0];
        y_rel = array[i][1]-eje[1];

        newX = (x_rel* cos(rot) - y_rel * sin(rot));
        newY = (x_rel * sin(rot) + y_rel * cos(rot));

        out.push([newX+eje[0],newY+eje[1]])
    }

    return out;
}

function interpolateBrush_I(p1,p2,alto){
  let x;
  let y;
  let alas = [];
  let points = [];
  points.push(p1);
  points.push(p1);

  //Primer punto 
  x=lerp(p1[0],p2[0],0.3)-0.12*alto;
  y=lerp(p1[1],p2[1],0.3);
  points.push([x,y])
  
  //Segundo punto 
  x=lerp(p1[0],p2[0],0.8)-0.02*alto;
  y=lerp(p1[1],p2[1],0.8);
  points.push([x,y])

  points.push(p2)
  points.push(p2)

  alas.push(points)
  /////////////////////////////////////////////////////////////////////

  let points1 = [];
  points1.push(p1);
  points1.push(p1);

  //Primer punto 
  x=lerp(p1[0],p2[0],0.3)+0.1025*alto;
  y=lerp(p1[1],p2[1],0.3);
  points1.push([x,y])
  
  //Segundo punto 
  x=lerp(p1[0],p2[0],0.8)+0.06*alto;
  y=lerp(p1[1],p2[1],0.8);
  points1.push([x,y])

  points1.push(p2)
  points1.push(p2)


  alas.push(points1)
  
  return alas;
}

function interpolateBrush_D(p1,p2,alto){
  let x;
  let y;
  let alas = [];
  let points = [];
  points.push(p1);
  points.push(p1);

  //Primer punto 
  
  x=lerp(p1[0],p2[0],0.3)-0.1025*alto;
  y=lerp(p1[1],p2[1],0.3);
  points.push([x,y])
  
  //Segundo punto 
  x=lerp(p1[0],p2[0],0.8)-0.06*alto;
  y=lerp(p1[1],p2[1],0.8);
  points.push([x,y])

  points.push(p2)
  points.push(p2)

  alas.push(points)
  /////////////////////////////////////////////////////////////////////

  let points1 = [];
  points1.push(p1);
  points1.push(p1);

  //Primer punto 
  x=lerp(p1[0],p2[0],0.3)+0.12*alto;
  y=lerp(p1[1],p2[1],0.3);
  points1.push([x,y])
  
  //Segundo punto 
  x=lerp(p1[0],p2[0],0.8)+0.02*alto;
  y=lerp(p1[1],p2[1],0.8);
  points1.push([x,y])

  points1.push(p2)
  points1.push(p2)


  alas.push(points1)
  
  return alas;
}


function isPolygon(point,polygon)
{
  
  point = { "x":point[0], "y":point[1] };
  
  let extremos = () =>{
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




function line_dist(ptos){
  let distanciaTotal = 0; 

  for(let i = 0; i<ptos.length-1;i++){
     let x1 =ptos[i][0];
     let y1 =ptos[i][1];

     let x2=ptos[i+1][0];
     let y2=ptos[i+1][1];

     distanciaTotal = distanciaTotal + dist(x1, y1, x2, y2);
  }

  return distanciaTotal;
}


function interpolatePolyline(ptos, num) {

  let n = num - ptos.length;
  let interpolated = [];
  let ns = [];


  let long = line_dist(ptos);
  //New_N Calculo
  for(let i=0;i<ptos.length-1;i++){
  
    let dis = line_dist([ptos[i],ptos[i+1]]);

    let factor = dis/long;
    let new_n = int(n*factor);
    
    ns.push(new_n);
   
  }

  //Correct NS
  let sum = ns.reduce((acc, val) => acc + val, 0);

  

  if (sum < n) {
    let minValue = min(...ns); // Encontrar el valor mínimo
    let minIndex = ns.indexOf(minValue);
    let difference = n - sum;
    ns[minIndex] += difference;

  } else if (sum > n) {
    let maxValue = max(...ns); // Encontrar el valor máximo
    let maxIndex = ns.indexOf(maxValue);
    let difference = sum - n;
    ns[maxIndex] -= difference;
  }

  for(let i=0;i<ptos.length-1;i++){
    
    
    new_line= interpolateLine(ptos[i],ptos[i+1],ns[i],[0,0],false);
    new_line.pop();
    
    interpolated = interpolated.concat(new_line);
   
  }

  interpolated.push(ptos[ptos.length-1]);



  return interpolated;
}



function interpolate_point(p1,p2,t){
  let x = lerp(p1[0],p2[0],t);
  let y = lerp(p1[1],p2[1],t);

  return [x,y];

}