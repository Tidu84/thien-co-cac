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

import { HAO_TU } from '../constants/haoTu';
describe('Lời 384 hào', () => {
  it('đủ 64 quẻ, mỗi quẻ 6 hào (Càn, Khôn thêm hào Dụng), tên hào đúng âm dương của quẻ', async () => {
    const { HEXAGRAMS_MAP } = await import('../constants');
    let tong = 0;
    for (let so = 1; so <= 64; so++) {
      const ds = HAO_TU[so];
      expect(ds.length).toBe(so <= 2 ? 7 : 6);
      ds.slice(0, 6).forEach((h, i) => {
        tong++;
        const viTri = ['初', '二', '三', '四', '五', '上'][i];
        expect(h.han.slice(0, 2)).toContain(viTri);
        expect(h.y.length).toBeGreaterThan(5);
      });
    }
    expect(tong).toBe(384);
    // Chữ 九 là vạch dương, 六 là vạch âm: ghép 6 hào phải ra đúng số quẻ
    for (let so = 1; so <= 64; so++) {
      const yang = HAO_TU[so].slice(0, 6).map((h) => h.han.slice(0, 2).includes('九'));
      expect(hexagramNumberFromYang(yang)).toBe(so);
    }
    expect(HEXAGRAMS_MAP[1]).toBeTruthy();
  });
});
