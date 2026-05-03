function tallo(eje,alto,rot,stroke){

    let p1 = eje;
    let p2_temp = [-alto* sin(rot),alto * cos(rot)];
    let p2 = [eje[0]-p2_temp[0],eje[1]-p2_temp[1]]

    let pto=interpolateLine(p1,p2,3,[-alto/10,alto/10],true)
    let ptoCurve=interpolateCurve(pto,3)
    
    drawCurve(pto,stroke)

    return ptoCurve
}

function create_mata(eje,alto,rot,col,stroke_tallo,stroke_hojas,type){
    let puntos=tallo(eje,alto,rot,stroke_tallo);
    let finalPoint = puntos[puntos.length-1];

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.3){
            create_leave([puntos[i][0],puntos[i][1]],random(alto/7,alto/5),random(50+rot,70+rot),col,stroke_hojas,type)  
        }
    }

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.3){
            create_leave([puntos[i][0],puntos[i][1]],random(alto/7,alto/5),random(-70+rot,-50+rot),col,stroke_hojas,type)  
        }
    }

    return finalPoint;
}

function create_leave(eje,alto,rot,col,stroke,type){
    if(type==1){
        create_leave1(eje,alto,rot,col,stroke);
    }
    if(type==2){
        create_leave2(eje,alto,rot,col,stroke);
    }
    if(type==3){
        create_leave3(eje,alto,rot,col,stroke);
    }
    if(type==4){
        create_leave4(eje,alto,rot,col,stroke);
    }
    if(type==5){
        create_leave5(eje,alto,rot,col,stroke,random(2,5));
    }
}


//===================================================

function create_flower(eje,alto,col,n,stroke){
    let space = 360/n;
    let curves = random(2,5);
    let t = random([1,2,3,4,5])

  

    if( t == 1)
    {
        for(let i=0;i<n;i++){

            create_leave1(eje,alto*random(0.7,1),space*i+random(-10,10),col,stroke)
            create_leave1(eje,alto*random(0.7,1),-space*i+random(-10,10),col,stroke);
        }
        
    }

    if(t == 2)
    {
        for(let i=0;i<n;i++){
           
            
            create_leave2(eje,alto*random(0.7,1),space*i+random(-10,10),col,stroke,curves);
            create_leave2(eje,alto*random(0.7,1),-space*i+random(-10,10),col,stroke,curves);
        }
    }

    if(t == 3)
    {
        for(let i=0;i<n;i++){
            
            create_leave3(eje,alto*random(0.7,1),space*i+random(-10,10),col,stroke,curves);
            create_leave3(eje,alto*random(0.7,1),-space*i+random(-10,10),col,stroke,curves);
        }
    }

    if(t == 4)
    {
        
        for(let i=0;i<n;i++){
            
            create_leave4(eje,alto*random(0.7,1),space*i+random(-10,10),col,stroke,curves);
            create_leave4(eje,alto*random(0.7,1),-space*i+random(-10,10),col,stroke,curves);
        }
    }

    if( t == 5)
    {
        for(let i=0;i<n;i++){
            
            create_leaveType5(eje,alto*random(0.7,1),space*i+random(-10,10),col,stroke)
            create_leaveType5(eje,alto*random(0.7,1),-space*i+random(-10,10),col,stroke);
        }
        
    }

    
}




function create_brush(eje,alto,col,capas,n,stroke){
    let rot;
    for(let j=0;j<capas;j++){
        for(let i=0;i<n;i++){
            rot = random(-70,70);
            if(rot<0){
                create_leave6(eje,alto*random(0.7,1),rot,col,stroke,0)
            }
            if(rot>=0){
                create_leave6(eje,alto*random(0.7,1),rot,col,stroke,1)
            }
            
        }
    }
}

function create_flower_tallo(eje,alto,alto_flor,rot,col,stroke_tallo,stroke_flor){
    let puntos=tallo(eje,alto,rot,stroke_tallo);
    let finalPoint = puntos[puntos.length-1];
   
   
    for(let i = 4;i<puntos.length-4;i++){
        if(random()<0.1){
    
            create_leave([puntos[i][0],puntos[i][1]],alto/5,random(50+rot,70+rot),col,5)  
        }
    }

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.1){
            create_leave([puntos[i][0],puntos[i][1]],alto/5,random(-70+rot,-50+rot),col,stroke_flor,5)  
        }
    }
    create_flower(finalPoint,alto_flor,col,int(random(10,15)),stroke_flor)
}

function create_flower_tallo1(eje,alto,alto_flor,col,type,stroke_tallo,stroke_flor){
    
    let p2 = [eje[0],eje[1]-alto];
    push()
    strokeWeight(stroke_tallo)
    line(eje[0],eje[1],p2[0],p2[1]);
    pop()
    if(type==1){
        create_flower(p2,alto_flor,col,int(random(10,15)),stroke_flor)
    }
    if(type==2){
        create_brush(p2,alto_flor,col,3,3,stroke_flor)
    }
}

function create_stick(eje,alto,col,rot,stroke_tallo,stroke_hojas){
    push()

    let puntos=tallo(eje,alto,rot,stroke_tallo);
    let finalPoint = puntos[puntos.length-1];

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.2){
            create_leave([puntos[i][0],puntos[i][1]],alto/3,random(50+rot,70+rot),col,stroke_hojas,random([1,2,3,4]))  
        }
    }

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.2){
            create_leave([puntos[i][0],puntos[i][1]],alto/3,random(-70+rot,-50+rot),col,stroke_hojas,random([1,2,3,4]))  
        }
    }

    create_leave(finalPoint,alto/5,random(-70+rot,70+rot),col,stroke_hojas,1)

}

function create_mata1(eje,alto,col,rot,stroke_tallo){
    push()
    let puntos=tallo(eje,alto,rot,stroke_tallo);
    let stick_alto;
    for(let i = 0;i<puntos.length;i++){
        if(random()<0.5){
            stick_alto = random(alto/9,alto/6);
            create_stick([puntos[i][0],puntos[i][1]],stick_alto,col,random(50+rot,70+rot),stroke_tallo/2,stroke_tallo/3)
             
        }
    }

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.5){
            stick_alto = random(alto/9,alto/6);
            create_stick([puntos[i][0],puntos[i][1]],stick_alto,col,random(-70+rot,-50+rot),stroke_tallo/2,stroke_tallo/3) 
        }
    }


    let flowerC = '';

    for(let i = 0; i < puntos.length; i++){
        if(random() < .2)
        {
            random() < .5 ? flowerC = canvasPal: flowerC = random(flowerPal);
            create_flower([puntos[i][0],puntos[i][1]],alto/20,flowerC,int(random(10,15)),stroke_tallo/2 * random(0.8,1.2))
        }
    }


    pop()
    

}



//--New Elements


function plant(eje,alto,rot,col,stroke_tallo,stroke_hojas,type)
{
    push()
    let puntos = tallo(eje,alto,rot,stroke_tallo);
    
    for(let i = 0;i<puntos.length;i++){
        if(random()<0.6 && i <= puntos.length - 5){
            random() < .5 ? col = random(grassPal): col = canvasPal;
            let m = map(puntos[i][1],puntos[0][1],puntos[puntos.length-1][1],alto/4.5,alto/16)
            create_leave([puntos[i][0],puntos[i][1]],m,random(50+rot,70+rot),col,stroke_hojas,type)  
            //random(alto/7,alto/5)
        }
    }

    for(let i = 0;i<puntos.length;i++){
        if(random()<0.6 && i <= puntos.length - 5){
            random() < .5 ? col = random(grassPal): col = canvasPal;
            let m = map(puntos[i][1],puntos[0][1],puntos[puntos.length-1][1],alto/4.5,alto/16)
            create_leave([puntos[i][0],puntos[i][1]],m,random(-70+rot,-50+rot),col,stroke_hojas,type)  
        }
    }


    if(random() < .6)
    {
        random() < .8 ? col = random(flowerPal): col = canvasPal;
        create_flower([puntos[puntos.length-1][0],puntos[puntos.length-1][1]],alto/int(random([5,6,7,8])),col,int(random(8,15)),stroke_tallo/2 * random(0.8,1.2))
        push()
        random() < .4 ? col = random(grassPal): col = canvasPal;
        fill("#000000")
        circle(puntos[puntos.length-1][0],puntos[puntos.length-1][1],alto/int(random(18,25)))
        pop()
    }
    else
    {
        random() < .4 ? col = random(flowerPal): col = canvasPal;
        create_brush([puntos[puntos.length-1][0],puntos[puntos.length-1][1]],alto/int(random([4,5,6,7])),col,int(random(5,10)),int(random(3,5)),stroke_tallo/2 * random(0.8,1.2))
    }

    
    

}


//--------------------------------------------------------------------------------------------------------------

function build(pos,ancho,alto){
    
    let patron = random([1,2,3,4,5,6]);
    //let patron = random([6]);
    let p1 = pos;
    let p2 = [p1[0]+ancho,p1[1]];
    let p3 = [p2[0],p2[1]-alto];
    let p4 = [p1[0],p1[1]-alto];

    let rect = [p1,p2,p3,p4];

    

    let ni = 20;
    let nd = 20;
    let ns = 20;
    let nin = 20;

    linea_i = interpolateLine(p1,p4,ni,[0,0],false)
    linea_d = interpolateLine(p2,p3,nd,[0,0],false)
    linea_s = interpolateLine(p4,p3,ns,[0,0],false)
    linea_inf = interpolateLine(p1,p2,nin,[0,0],false)

    
    //drawPoint(rect,"#000000",10);
    //drawPoint(linea_i,"#000000",10);
    //drawPoint(linea_d,"#000000",10);
    //drawPoint(linea_s,"#000000",10);
    //drawPoint(linea_in,"#000000",10);

    

    //--Cupula
    let x1 = p1[0];
    let y1 = p1[1];
    let x2 = p2[0];
    let y2 = p2[1];
    let x3 = p3[0];
    let y3 = p3[1];
    let x4 = p4[0];
    let y4 = p4[1];
  
    array = [ [x1,y1], [x2,y2], [x3,y3], [x4,y4]];
  
  
    
    let c = random([1,2,3])
    push()
    stroke(ink)
    strokeWeight(height * 0.005)
    fill(back)
    rectMode(CENTER)
    
    
    if(c == 1)
    {
      circle(x4 + ancho*.5,y4,ancho*.5)
      random() < .5 ? circle(x4 + ancho*.5,y4,ancho*.3):null;
      random() < .5 ? circle(x4 + ancho*.5,y4,ancho*.2):null;
    }
    if(c == 2)
    {
      square(x4 + ancho*.5,y4,ancho*.5)
      random() < .5 ? square(x4 + ancho*.5,y4,ancho*.3):null;
      random() < .5 ? square(x4 + ancho*.5,y4,ancho*.2):null;
    }
    if(c == 3)
    {
      push()
      beginShape()
      vertex(x4 + ancho*.2,y4)
      vertex(x3 - ancho*.2,y4)
      vertex(x4 + ancho*.5,y4 - ancho * 0.25)
      endShape(CLOSE)
  
      if(random() < .5)
      {
        beginShape()
        vertex(x4 + ancho*.3,y4)
        vertex(x3 - ancho*.3,y4)
        vertex(x4 + ancho*.5,y4 - ancho * 0.15)
        endShape(CLOSE)
      }
      pop()
    
    }
  
  
    if(random() <= .4)
    {
      beginShape()
      vertex(x4 + ancho*.5,y4 - ancho * 0.5)
      vertex(x4 + ancho*.5,y4 - ancho * 0.25)
      endShape()
  
      push()
      random() < .5 ? circle(x4 + ancho*.5,y4 - ancho * 0.5,alto * 0.02):square(x4 + ancho*.5,y4 - ancho * 0.5,alto * 0.02)
      pop()
  
      if(random() < .5)
      {
      let d = dist(x4 + ancho*.5,y4 - ancho * 0.5,x4 + ancho*.5,y4 - ancho * 0.25)
      beginShape()
      vertex( (x4 + ancho*.5) - d/2 ,((y4 - ancho * 0.5) + (y4 - ancho * 0.25))/2)
      vertex( (x4 + ancho*.5) + d/2 ,((y4 - ancho * 0.5) + (y4 - ancho * 0.25))/2)
      endShape()
      }
    }
  
    
  
    pop()

    ////////////////////////////////////////////////////////////////////////////////////////////////////
    //Draw Rect
    draw_rect(rect,back,ink,maxCanvas*0.005);

    /////////////////////////////////////////////////////////////////////////////////////////////////////
    //Vertical line
   if(patron==1){
       let n = int(random(5,15));
       let linea_s = interpolateLine(p4,p3,n,[0,0],false);
       let linea_inf = interpolateLine(p1,p2,n,[0,0],false);
       
       for(let i = 0; i<linea_s.length;i++){
            draw_line([linea_s[i],linea_inf[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
       }

    }

    //Horizontal Line
    if(patron==2){
        let n = int(random(5,15));
        let linea_i = interpolateLine(p1,p4,n,[0,0],false)
        let linea_d = interpolateLine(p2,p3,n,[0,0],false)
        
        for(let i = 0; i<linea_i.length;i++){
             draw_line([linea_i[i],linea_d[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
 
     }

     //Mixed Line
     if(patron==3){
        let n1 = int(random(1,10));
    
        let linea_i = interpolateLine(p1,p4,n1,[0,0],false)
        let linea_d = interpolateLine(p2,p3,n1,[0,0],false)
        
        for(let i = 0; i<linea_i.length;i++){
             draw_line([linea_i[i],linea_d[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
        

        let n2 = int(random(1,10));
        let linea_s = interpolateLine(p4,p3,n2,[0,0],false);
        let linea_inf = interpolateLine(p1,p2,n2,[0,0],false);
       
        for(let i = 0; i<linea_s.length;i++){
            draw_line([linea_s[i],linea_inf[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
     }

     //Horizontal + Mixed
     if(patron==4){
        
        
        let t = random(0.6,0.8);
        let balance_i = [lerp(p1[0],p4[0],t),lerp(p1[1],p4[1],t)];
        let balance_d = [balance_i[0]+ancho,balance_i[1]];


        let n = int(random(10,15));
        let linea_ia = interpolateLine(balance_i,p4,n,[0,0],false)
        let linea_da = interpolateLine(balance_d,p3,n,[0,0],false)
        
        for(let i = 0; i<linea_ia.length;i++){
             draw_line([linea_ia[i],linea_da[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }


        let n1 = int(random(1,10));
    
        let linea_i = interpolateLine(p1,balance_i,n1,[0,0],false)
        let linea_d = interpolateLine(p2,balance_d,n1,[0,0],false)
        
        for(let i = 0; i<linea_i.length;i++){
             draw_line([linea_i[i],linea_d[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
        

        let n2 = int(random(1,10));
        let linea_s = interpolateLine(balance_i,balance_d,n2,[0,0],false);
        let linea_inf = interpolateLine(p1,p2,n2,[0,0],false);
       
        for(let i = 0; i<linea_s.length;i++){
            draw_line([linea_s[i],linea_inf[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
     }

     //Horizontal + Mixed
     if(patron==5){
        
        
        let t = random(0.6,0.8);
        let balance_i = [lerp(p1[0],p4[0],t),lerp(p1[1],p4[1],t)];
        let balance_d = [balance_i[0]+ancho,balance_i[1]];


        let n = int(random(10,15));
        let linea_sa = interpolateLine(p4,p3,n,[0,0],false)
        let linea_ia = interpolateLine(balance_i,balance_d,n,[0,0],false)
        
        for(let i = 0; i<linea_ia.length;i++){
             draw_line([linea_sa[i],linea_ia[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }


        let n1 = int(random(1,10));
    
        let linea_i = interpolateLine(p1,balance_i,n1,[0,0],false)
        let linea_d = interpolateLine(p2,balance_d,n1,[0,0],false)
        
        for(let i = 0; i<linea_i.length;i++){
             draw_line([linea_i[i],linea_d[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
        

        let n2 = int(random(1,10));
        let linea_s = interpolateLine(balance_i,balance_d,n2,[0,0],false);
        let linea_inf = interpolateLine(p1,p2,n2,[0,0],false);
       
        for(let i = 0; i<linea_s.length;i++){
            draw_line([linea_s[i],linea_inf[i]],ink,random(maxCanvas*0.001,maxCanvas*0.003));
        }
     }
    
        
     if(patron == 6){
        let x = 0;
        let y = 0;
        let n = 160;
        let sp = height * 0.006;
        let si = height * 0.006;
    
    
        for(let i = 0; i < n; i++){
          for(let j = 0; j < n;j++){
            if(isPolygon([x,y],array)){
              rectMode(CENTER)
              push()
              stroke(ink)
              random() < .5 ? fill(ink):fill(back);
              random() < .7 ? square(x,y,si * random(0.5,1)):null;
              pop()
            }
            x+=si +sp;
          }
          x = 0;
            y += si + sp;
        }
      }
    //////////////////////////////////////////////////////////////////////////////////////////////////////////
    
    
    //Shadows
    let shadows = random([1,2,3,4]);
    let intensity = 20;

    if(shadows==1){
        
        let pm_inf = interpolate_point(p1,p2,random(0.2,0.7));
        let pm_sup = interpolate_point(p4,p3,random(0.2,0.7));
        
        let ptos_iz = [p4,p1,pm_inf];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        

        let ptos_d = [p4,pm_sup,pm_inf];
        let line_d= interpolatePolyline(ptos_d , intensity);

        for(let i=0;i<line_d.length;i++){
            draw_line([line_iz[i],line_d[i]],ink,maxCanvas*0.002);
        }
   
    
    }


    if(shadows==2){
        
        let pm_inf = interpolate_point(p1,p2,random(0.2,0.7));
        let pm_sup = interpolate_point(p4,p3,random(0.2,0.7));
        
        let ptos_iz = [pm_sup,p4,p1];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        

        let ptos_d = [pm_sup,pm_inf,p1];
        let line_d= interpolatePolyline(ptos_d , intensity);

        for(let i=0;i<line_d.length;i++){
            draw_line([line_iz[i],line_d[i]],ink,maxCanvas*0.002);
        }
   
        //drawPoint(line_iz,"#000000",10,10)
        //drawPoint(line_d,"#ffffff",10,10)
    }

    if(shadows==3){
  
        let pm_inf = interpolate_point(p1,p2,random(0.2,0.7));
        let pm_sup = interpolate_point(p4,p3,random(0.2,0.7));
        
        let ptos_iz = [pm_sup,p4,p1];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        

        let ptos_d = [pm_sup,pm_inf,p1];
        let line_d= interpolatePolyline(ptos_d , intensity);

        for(let i=0;i<line_d.length;i++){
            draw_line([line_iz[i],line_d[i]],ink,maxCanvas*0.002);
        }
        

        pm_inf = interpolate_point(p1,p2,random(0.2,0.7));
        pm_sup = interpolate_point(p4,p3,random(0.2,0.7));
        
        ptos_iz = [p4,p1,pm_inf];
        line_iz= interpolatePolyline(ptos_iz , 50)

        

        ptos_d = [p4,pm_sup,pm_inf];
        line_d= interpolatePolyline(ptos_d , 50);

        for(let i=0;i<line_d.length;i++){
            draw_line([line_iz[i],line_d[i]],ink,maxCanvas*0.002);
        }
        
    }


    if(shadows==4){
        
        let  t = 1/intensity;


        let ptos_iz = [p4,p3];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        

        let ptos_d = [p1,p2];
        let line_d= interpolatePolyline(ptos_d , intensity);

        for(let i=0;i<line_d.length;i++){
            let new_point = interpolate_point(line_d[i],line_iz[i],t*i);
            let factor = line_dist([line_iz[i],new_point])*random(0,0.4);
            //let yFactor = new_point[1]*random(0.2, 1); // Adjust the range as needed
            new_point[1] -= factor;

            draw_line([line_iz[i],new_point],ink,maxCanvas*0.002);
        }
        
        //drawPoint(line_iz,"#000000",10,10)
        //drawPoint(line_d,"#ffffff",10,10)
    }

    //Some details  
    let details= random([1,2]);

    //Vertical details
    if(details==1){
        let intensity = 30;

        let ptos_iz = [p4,p3];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        
        let ptos_d = [p1,p2];
        let line_d= interpolatePolyline(ptos_d , intensity);



        for(let i=0;i<line_d.length;i++){
            let t1 = random(0.2,0.7);
            let t2 = t1+random(0.1,0.3);
            let pto1 = interpolate_point(line_iz[i],line_d[i],t1);
            let pto2 = interpolate_point(line_iz[i],line_d[i],t2);

            if (random()<0.2){
                draw_line([pto1,pto2],ink,maxCanvas*0.003);
            }
            
        }
   
    }


    //Horizontal details
    if(details==2){
        let intensity = 30;

        let ptos_iz = [p1,p4];
        let line_iz= interpolatePolyline(ptos_iz , intensity)

        
        let ptos_d = [p2,p3];
        let line_d= interpolatePolyline(ptos_d , intensity);



        for(let i=0;i<line_d.length;i++){
            let t1 = random(0.2,0.7);
            let t2 = t1+random(0.1,0.3);
            let pto1 = interpolate_point(line_iz[i],line_d[i],t1);
            let pto2 = interpolate_point(line_iz[i],line_d[i],t2);

            if (random()<0.2){
                draw_line([pto1,pto2],ink,maxCanvas*0.003);
            }
            
        }
   
    }

    draw_rect(rect,[255,0],ink,maxCanvas*0.005);

}



