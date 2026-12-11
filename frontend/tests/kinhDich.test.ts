import { describe, it, expect } from 'vitest';
import { hexagramNumberFromYang, TRIGRAM_NAMES } from '../services/ichingService';
import { HEXAGRAMS_MAP } from '../constants';
// [thượng, hạ] theo thứ tự Văn Vương (đối chiếu bảng 64 quẻ trong Chu Dịch)
const STD: [string,string][] = [['Càn','Càn'],['Khôn','Khôn'],['Khảm','Chấn'],['Cấn','Khảm'],['Khảm','Càn'],['Càn','Khảm'],['Khôn','Khảm'],['Khảm','Khôn'],['Tốn','Càn'],['Càn','Đoài'],['Khôn','Càn'],['Càn','Khôn'],['Càn','Ly'],['Ly','Càn'],['Khôn','Cấn'],['Chấn','Khôn'],['Đoài','Chấn'],['Cấn','Tốn'],['Khôn','Đoài'],['Tốn','Khôn'],['Ly','Chấn'],['Cấn','Ly'],['Cấn','Khôn'],['Khôn','Chấn'],['Càn','Chấn'],['Cấn','Càn'],['Cấn','Chấn'],['Đoài','Tốn'],['Khảm','Khảm'],['Ly','Ly'],['Đoài','Cấn'],['Chấn','Tốn'],['Càn','Cấn'],['Chấn','Càn'],['Ly','Khôn'],['Khôn','Ly'],['Tốn','Ly'],['Ly','Đoài'],['Khảm','Cấn'],['Chấn','Khảm'],['Cấn','Đoài'],['Tốn','Chấn'],['Đoài','Càn'],['Càn','Tốn'],['Đoài','Khôn'],['Khôn','Tốn'],['Đoài','Khảm'],['Khảm','Tốn'],['Đoài','Ly'],['Ly','Tốn'],['Chấn','Chấn'],['Cấn','Cấn'],['Tốn','Cấn'],['Chấn','Đoài'],['Chấn','Ly'],['Ly','Cấn'],['Tốn','Tốn'],['Đoài','Đoài'],['Tốn','Khảm'],['Khảm','Đoài'],['Tốn','Đoài'],['Chấn','Cấn'],['Khảm','Ly'],['Ly','Khảm']];
const bits=(t:string)=>{const c=TRIGRAM_NAMES.indexOf(t);return [!!(c&1),!!(c&2),!!(c&4)];};
const VAT:Record<string,string>={Càn:'Thiên',Khôn:'Địa',Chấn:'Lôi',Khảm:'Thủy',Cấn:'Sơn',Tốn:'Phong',Ly:'Hỏa',Đoài:'Trạch'};
describe('64 quẻ',()=>{ it('đúng số và tên',()=>{ const bad:string[]=[];
  STD.forEach(([u,l],i)=>{ const n=hexagramNumberFromYang([...bits(l),...bits(u)]); if(n!==i+1) bad.push(`#${i+1} ra ${n}`);
   const name=HEXAGRAMS_MAP[i+1]?.name||'THIẾU'; if(u!==l && !name.startsWith(VAT[u]+' '+VAT[l])) bad.push(`#${i+1} tên "${name}" cần ${VAT[u]} ${VAT[l]}`);});
  expect(bad).toEqual([]); });});
