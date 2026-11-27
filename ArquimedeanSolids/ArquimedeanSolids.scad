// Arquimedean Solids
// (C) @oblomobka - 2024.09
// GPL license

/*  LIST OF ARQUIMEDEAN SOLIDS
    -----------------------                        
    - Truncated Tetrahedron         - tT
    - Cuboctahedron                 - aC = aO = eT
    - Truncated Octahedron          - t0 = bT
    - Truncated Cube                - tC
    - Rhombicuboctahedron           - eC = eO
    - Snub Cube (laevo)             - sC = sO
    - Snub Cube (dextro)            - sC = sO
    - Icosidodecahedron             - aD = aI
    - Truncated Cuboctahedron       - bC = bO
    - Truncated Icosahedron         - tI
    - Truncated Dodecahedron        - tD
    - Rhombicosidodecahedron        - eD = eI
    - Snub Dodecahedron (laevo)     - sD = sI
    - Snub Dodecahedron (dextro)    - sD = sI    
    - Truncated Icosidodecahedron   - bD = bI
*/


/* **CUSTOMIZER VARIABLES** */
// Type of Platonic Solid
type = "Dodecahedron"; //["Tetrahedron", "Cube", "Octahedron", "Dodecahedron", "Icosahedron"]
// Size of the solid
edge = 10; //[10:100]
// Parameter on which the solid is built
position = "Center"; //["Center", "Face"]
// Parameter on which the solid is built
accordingTo = "height"; //["edge", "height", "radioCircumscribed", "radioInscribed"]

/* **External files** */
use <Cuboctahedron.scad>
use <Icosidodecahedron.scad>
use <Rhombicosidodecahedron.scad>
use <Rhombicuboctahedron.scad>
use <SnubCube.scad>
use <SnubDodecahedron.scad>
use <TruncatedCube.scad>
use <TruncatedCuboctahedron.scad>
use <TruncatedDodecahedron.scad>
use <TruncatedIcosahedron.scad>
use <TruncatedIcosidodecahedron.scad>
use <TruncatedOctahedron.scad>
use <TruncatedTetrahedron.scad>



// This module is able to render any Arquimedean Solid, defined by its edge, height, radio of circumscribed sphere and radio of inscribed sphere
module ArquimedeanSolids ( type = "", size = 30, accordingTo = "edge"){
    
}
/* **RENDERING OF SOLIDS** */
matrix = 60;

translate([matrix*0,0,0])
    Cuboctahedron ( edge = edge, position = position);
translate([matrix*1,0,0])
    Icosidodecahedron ( edge = edge, position = position);
translate([matrix*2,0,0])
    Rhombicosidodecahedron ( edge = edge, position = position);
translate([matrix*3,0,0])
    Rhombicuboctahedron ( edge = edge, position = position);
translate([matrix*4,matrix/2,0])
    SnubCube ( edge = edge, position = position, chiral="Dextro");
translate([matrix*4,-matrix/2,0])
    SnubCube ( edge = edge, position = position, chiral="Laevo");
translate([matrix*5,0,0])
    TruncatedCube ( edge = edge, position = position);
translate([matrix*6,0,0])
    TruncatedCuboctahedron ( edge = edge, position = position);
translate([matrix*7,0,0])
    TruncatedDodecahedron ( edge = edge, position = position);
translate([matrix*8,0,0])
    TruncatedIcosahedron ( edge = edge, position = position);
translate([matrix*9,matrix/2,0])
    SnubDodecahedron ( edge = edge, position = position, chiral="Dextro");
translate([matrix*9,-matrix/2,0])
    SnubDodecahedron ( edge = edge, position = position, chiral="Laevo");
translate([matrix*10,0,0])
    TruncatedIcosidodecahedron ( edge = edge, position = position);
translate([matrix*11,0,0])
    TruncatedOctahedron ( edge = edge, position = position);
translate([matrix*12,0,0])
    TruncatedTetrahedron ( edge = edge, position = position);    
    