// Dürer's Solid
// (C) @oblomobka - 2024.09
// GPL license
// Data from http://dmccooey.com/polyhedra/Durer.txt. Copyright © 2015 David I. McCooey.

/* **CUSTOMIZER VARIABLES** */
// Edge
edge = 30; // [10:100]

/* **MODULES** */   
module DurersSolid(edge=20){
    // Durer's Solid with 3*pi/7 apex angle ( ≈77.142857143 degrees) and 4/7 truncation
    C0 = 0.205698288537214990965172182329;
    C1 = 0.347016074064856157129977942028;
    C2 = 0.356279886776419160300002790860;
    C3 = 0.359972004940126234189051319076;
    C4 = 0.411396577074429981930344364658;
    C5 = 0.623489801858733530525004884004;
    C6 = 0.644458423263304291812816178052;
    C7 = 0.719944009880252468378102638152;
    
    
    Dpoints = [
    
        [0.0,  C7, -C1],
        [0.0, -C7,  C1],
        [ C5,  C3,  C1],
        [ C5, -C3, -C1],
        [-C5,  C3,  C1],
        [-C5, -C3, -C1],
        [-C2,  C0,  C6],
        [ C2, -C0, -C6],
        [ C2,  C0,  C6],
        [-C2, -C0, -C6],
        [0.0, -C4,  C6],
        [0.0,  C4, -C6] 
        
        ];
         
    Dfaces = [
    
        [  0, 11,  9,  5,  4 ],
        [  1, 10,  6,  4,  5 ],
        [  2,  8, 10,  1,  3 ],
        [  3,  7, 11,  0,  2 ],
        [  4,  6,  8,  2,  0 ],
        [  5,  9,  7,  3,  1 ],
        [  6, 10,  8 ],
        [  7,  9, 11 ]


        ];
    
scale([edge,edge,edge]) polyhedron(Dpoints,Dfaces);        
         
}

/* **RENDERING OF SOLIDS** */
DurersSolid ( edge = edge);