// Faces of polyhedros
// (C) @oblomobka - 2024.09
// GPL license

/* **CUSTOMIZER VARIABLES** */
// Edge
side = 30; // [10:100]
// Center of the solid or stand over a face
offs = 2; // [1:20]
// Polyhedron
solid = "Tetrahedron"; // ["Tetrahedron", "Octahedron", "Icosahedron"]

/* **MODULES** */
module TriangleFace(side = 40, offs= 3, solid = "Tetrahedron"){
    if ( solid == "Tetrahedron" || solid == "T") { TriangleTetrahedron(side = side, offs = offs);}
    else if ( solid == "Octahedron" || solid == "O") { TriangleOctahedron(side = side, offs = offs);}
    else if ( solid == "Icosahedron" || solid == "I") { TriangleIcosahedron(side = side, offs = offs);}
}
module TriangleTetrahedron (side = 40, offs= 3){
    
    dAng = acos (1/3);             // diehedral angle of Tetrahedron =70,53º
                
    a = side / 2;
    b = a * tan(60);  
           
    y = offs / cos (60);
    x = offs / tan (30);
    z = offs * tan (dAng / 2);
    
    // Definition of points and faces      
    Tpoints=[ // Para tetrahedron (angulo dihedro <90)
        [ 0, b, 0], [ a, 0, 0 ], [ -a, 0, 0],
        [ 0, b - y, z], [ a -x , offs, z], [ -a+ x, offs, z],
        [ 0, b - y, 0], [ a -x , offs, 0], [ -a+ x, offs, 0]
        ];
    
    Tfaces=[
        [ 0, 2, 8, 6], [ 0, 6, 7, 1], [ 1, 7, 8, 2],    // Floor
        [ 0, 1, 4, 3], [ 0, 3, 5, 2], [ 1, 2, 5, 4],    // ext Walls
        [ 5, 8, 7, 4], [ 3, 6, 8, 5], [ 3, 4, 7, 6]     // int Walls
    ];
    
    polyhedron( Tpoints, Tfaces);
}
module TriangleOctahedron (side = 40, offs= 3){
    
    dAng = acos (-1/3);            // diehedral angle of Octahedron =109,47º
             
    a = side / 2;
    b = a * tan(60);
    c = offs / tan (dAng/2);  
    d = c / tan (30);
    e = c / sin (30);
    f = offs;
    g = f / tan (30);
    h = f / sin (30);    
    
    // Definition of points and faces
    Tpoints=[ // Para  (angulo dihedro >=90)
        [ 0, b, 0], [ a, 0, 0 ], [ -a, 0, 0],
        [ 0, b - e, offs], [ +(a - d), c, offs], [ -(a - d), c, offs],
        [ 0, b - h, 0], [ +(a - g), f, 0], [ -(a - g), f, 0],
        ];    
        
    Tfaces=[
        [ 0, 2, 8, 6], [ 0, 6, 7, 1], [ 1, 7, 8, 2],    // Floor
        [ 0, 1, 4, 3], [ 0, 3, 5, 2], [ 1, 2, 5, 4],    // ext walls
        [ 5, 8, 7, 4], [ 3, 6, 8, 5], [ 3, 4, 7, 6]     // int Walls
    ];
    
    polyhedron( Tpoints, Tfaces);
}

module TriangleIcosahedron (side = 40, offs= 3){

    dAng = acos (-sqrt(5)/3);      // diehedral angle of Icosahedron = 138,19
      
    a = side / 2;
    b = a * tan(60);
    c = offs / tan (dAng/2);  
    d = c / tan (30);
    e = c / sin (30);
    f = offs;
    g = f / tan (30);
    h = f / sin (30);    
    
    // Definition of points and faces
    Tpoints=[ // Para  (angulo dihedro >=90)
        [ 0, b, 0], [ a, 0, 0 ], [ -a, 0, 0],
        [ 0, b - e, offs], [ +(a - d), c, offs], [ -(a - d), c, offs],
        [ 0, b - h, 0], [ +(a - g), f, 0], [ -(a - g), f, 0],
        ];    
        
    Tfaces=[
        [ 0, 2, 8, 6], [ 0, 6, 7, 1], [ 1, 7, 8, 2],    // Floor
        [ 0, 1, 4, 3], [ 0, 3, 5, 2], [ 1, 2, 5, 4],    // ext walls
        [ 5, 8, 7, 4], [ 3, 6, 8, 5], [ 3, 4, 7, 6]     // int Walls
    ];
    
    polyhedron( Tpoints, Tfaces);
}

/* **RENDERING** */
//TriangleTetrahedron(side = side, offs= offs);
TriangleFace(side = side, offs= offs, solid=solid);
/*rotate([-90+48.19, 0, 0]){
   mirror([0, 1, 0]){  
        TriangleFace(side = side, offs= offs, solid=solid);
   }
}*/