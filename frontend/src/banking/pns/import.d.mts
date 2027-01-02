import type {InputRow} from './compare.mjs';
export interface ParsedCsv {headers:string[];rows:string[][]}
export function parseCsv(text:string,options?:{delimiter?:string;maxRows?:number}):ParsedCsv;
export function mapRows(parsed:ParsedCsv,mapping:Record<string,string>):InputRow[];
