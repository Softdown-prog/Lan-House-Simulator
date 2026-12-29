import type {Point} from "./types.js";
import {parse,add,mul,sub,type Rational} from "../vendor/geo-notebook/rational.js";
import {compareRadicalSums} from "../vendor/geo-notebook/radicals.js";

/** Representa o decimal canônico de Number exatamente no Geo Notebook. */
function decimal(value:number):Rational {
 if(!Number.isFinite(value))throw new RangeError("invalid_route_coordinate");
 const match=/^(-?)([0-9]+)(?:\.([0-9]+))?(?:e([+-]?[0-9]+))?$/.exec(String(value));
 if(!match)throw new RangeError("invalid_route_coordinate");
 const [,sign,whole,fraction="",exponent="0"]=match;
 const power=Number(exponent)-fraction.length;
 // O parser upstream aceita até 128 dígitos por parte.
 if(Math.abs(power)>127)throw new RangeError("route_coordinate_out_of_range");
 const digits=sign+whole+fraction;
 return power>=0?parse(digits+"0".repeat(power)):parse(digits+"/1"+"0".repeat(-power));
}

function radicands(origin:Point,route:readonly Point[]):Rational[] {
 let previous=[decimal(origin.x),decimal(origin.y)] as const;
 return route.map(point=>{
  const current=[decimal(point.x),decimal(point.y)] as const;
  const dx=sub(current[0],previous[0]),dy=sub(current[1],previous[1]);
  previous=current;
  return add(mul(dx,dx),mul(dy,dy));
 });
}

/** Decide apenas o encurtamento opcional de rota, nunca sua legalidade.
 * A margem antiga é 0,5: L(nova)+0,5 < L(atual).
 * Inconclusivo ou entrada fora de contrato mantém o trajeto anterior;
 * a recuperação de cliente bloqueado continua independente no motor existente.
 */
export function isRouteShorterByHalf(origin:Point,candidate:readonly Point[],current:readonly Point[]):boolean {
 // Limite de 64 radicandos por lado, contando a margem.
 if(!candidate.length||!current.length||candidate.length>63||current.length>64)return false;
 try {
  const left=radicands(origin,candidate);
  left.push(parse("1/4")); // sqrt(1/4) = 1/2.
  return compareRadicalSums(left,radicands(origin,current),128)===-1;
 }catch(error){
  if(error instanceof RangeError)return false;
  throw error;
 }
}
