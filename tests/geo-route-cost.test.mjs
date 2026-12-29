import test from "node:test";
import assert from "node:assert/strict";
import {isRouteShorterByHalf} from "../dist/js/sim/geoRouteCost.js";
import {createGame} from "../dist/js/sim/engine.js";
import {moveRoute} from "../dist/js/sim/customerMotion.js";
import {crowdRoute} from "../dist/js/sim/crowdNavigation.js";
import {canTraverseLocalStep} from "../dist/js/sim/navigation.js";
const origin={x:2,y:4},destination={x:5,y:4};
const detour=h=>[{x:2,y:4+h},origin,{x:3,y:4},{x:4,y:4},destination];

test("Geo conserva o limite estrito de meia unidade, inclusive empate decimal",()=>{
 assert.equal(isRouteShorterByHalf(origin,[destination],detour(.25)),false);
 assert.equal(isRouteShorterByHalf(origin,[destination],detour(.250000000000001)),true);
 assert.equal(isRouteShorterByHalf(origin,[destination],detour(.249999999999999)),false);
 assert.equal(isRouteShorterByHalf(origin,[destination],[destination]),false);
});

test("compara comprimento poligonal de verdade, não apenas extremidades ou quadrados",()=>{
 const o={x:0,y:0},d={x:3,y:4};
 assert.equal(isRouteShorterByHalf(o,[d],[{x:3,y:0},d]),true);
 assert.equal(isRouteShorterByHalf(o,[d],[{x:1.5,y:2},d]),false);
 assert.equal(isRouteShorterByHalf(o,[d],[{x:3,y:4.2},d]),false);
});

test("coordenadas inválidas, rotas vazias ou fora de orçamento não substituem a rota",()=>{
 assert.equal(isRouteShorterByHalf(origin,[{x:NaN,y:4}],detour(1)),false);
 assert.equal(isRouteShorterByHalf(origin,[{x:Infinity,y:4}],detour(1)),false);
 assert.equal(isRouteShorterByHalf(origin,[{x:1e-300,y:4}],detour(1)),false);
 assert.equal(isRouteShorterByHalf(origin,[],detour(1)),false);
 assert.equal(isRouteShorterByHalf(origin,[destination],Array(65).fill(destination)),false);
});

test("runtime real encurta caminho de saída se a melhoria é comprovada",()=>{
 const s=createGame(),points=detour(1),c={id:1,...origin,stage:"leaving",target:points[0],route:points.slice(1),stalledMinutes:0};
 s.customers=[c];
 const direct=crowdRoute(s,c,destination);assert.deepEqual(direct,[destination]);
 assert.equal(moveRoute(s,c),false); // ainda caminhando
 assert.deepEqual(c.target,destination);
 assert.equal(c.route.length,0);
 assert.equal(canTraverseLocalStep(s,origin,{x:c.x,y:c.y}),true);
 assert.equal(c.y,origin.y);
 assert.ok(c.x>origin.x&&c.x<destination.x);
});

test("runtime real preserva desvio se a melhoria é exatamente 0,5",()=>{
 const s=createGame(),points=detour(.25),c={id:1,...origin,stage:"leaving",target:points[0],route:points.slice(1),stalledMinutes:0};
 s.customers=[c];
 assert.deepEqual(crowdRoute(s,c,destination),[destination]);
 assert.equal(moveRoute(s,c),false);
 assert.notDeepEqual(c.target,destination);
 assert.equal(c.nextCrowdRetryMinute,s.totalMinutes+4);
 assert.equal(canTraverseLocalStep(s,origin,{x:c.x,y:c.y}),true);
});
