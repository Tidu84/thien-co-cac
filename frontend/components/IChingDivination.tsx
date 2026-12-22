import React, { useState, useEffect, useRef } from 'react';
import { IChingLine, IChingResult } from '../types';
import { HEXAGRAMS_MAP } from '../constants';
import { castHexagram } from '../services/ichingService';
import { explainIChingWithGemini } from '../services/geminiService';
import { getActiveDossierName } from '../services/dossierService';
import { RotateCcw, Loader2, CheckCircle2, Sparkles } from 'lucide-react';
import { cuonToi } from '../services/cuonToi';
import { luuQueHomNay } from '../services/nhipHangNgayService';
import { HAO_TU, LoiHao } from '../constants/haoTu';
import { locChuHanKhoiVanBan } from '../services/formatNoiDungSo';

/** Lời các hào đổi; đổi cả 6 hào ở quẻ Càn/Khôn thì đọc hào Dụng. */
function loiHaoDoi(so: number, vachDoi: number[]): LoiHao[] {
  const ds = HAO_TU[so] || [];
  if (vachDoi.length === 6 && ds[6]) return [ds[6]];
  return vachDoi.map((v) => ds[v - 1]).filter(Boolean);
}

interface IChingProps {
  initialQuestion?: string;
  onSaveResult: (record: { title: string; summary: string; fullContent: string; type: 'iching'; personName?: string }) => void;
}

/**
 * Kim Quy chỉ lối: gieo quẻ Kinh Dịch bằng ba đồng xu, sáu lần (lối gieo quẻ bằng tiền xu).
 * Người dùng chạm (hoặc lắc máy) vào mai rùa, mỗi lần rùa nhả ba đồng xu thành một vạch của quẻ.
 * Mặt ngửa tính 3, mặt sấp tính 2: tổng 6, 7, 8, 9 cho vạch đứt đổi, vạch liền, vạch đứt, vạch liền đổi.
 */

const CAU_HOI_NHANH = ['Hôm nay tôi nên làm gì?', 'Việc làm sắp tới thế nào?', 'Chuyện tình cảm ra sao?', 'Tiền bạc có khá lên không?'];

const tungMotDongXu = () => (Math.random() < 0.5 ? 3 : 2);

const taoVach = (): { vach: IChingLine; xu: [number, number, number] } => {
  const xu: [number, number, number] = [tungMotDongXu(), tungMotDongXu(), tungMotDongXu()];
  const tong = xu[0] + xu[1] + xu[2];
  return { xu, vach: { value: tong, isYang: tong === 7 || tong === 9, isChanging: tong === 6 || tong === 9 } };
};

const tenQue = (so: number) => HEXAGRAMS_MAP[so]?.name || `Quẻ số ${so}`;

/** Hình rùa vẽ tay bằng SVG: mai có 13 mảnh, đầu và bốn chân. */
const MaiRua: React.FC<{ dangLac: boolean }> = ({ dangLac }) => (
  <svg viewBox="0 0 200 170" className={`w-48 h-40 sm:w-56 sm:h-48 drop-shadow-[0_0_18px_rgba(234,179,8,0.35)] ${dangLac ? 'kimquy-lac' : 'kimquy-tho'}`} aria-hidden="true">
    <defs>
      <radialGradient id="kq-mai" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="55%" stopColor="#d97706" />
        <stop offset="100%" stopColor="#78350f" />
      </radialGradient>
    </defs>
    {/* chân */}
    <ellipse cx="45" cy="55" rx="16" ry="11" fill="#65a30d" transform="rotate(-35 45 55)" />
    <ellipse cx="155" cy="55" rx="16" ry="11" fill="#65a30d" transform="rotate(35 155 55)" />
    <ellipse cx="48" cy="130" rx="16" ry="11" fill="#65a30d" transform="rotate(35 48 130)" />
    <ellipse cx="152" cy="130" rx="16" ry="11" fill="#65a30d" transform="rotate(-35 152 130)" />
    {/* đầu */}
    <ellipse cx="100" cy="18" rx="17" ry="15" fill="#84cc16" />
    <circle cx="93" cy="14" r="2.6" fill="#1c1917" />
    <circle cx="107" cy="14" r="2.6" fill="#1c1917" />
    {/* đuôi */}
    <path d="M100 152 L94 166 L106 166 Z" fill="#65a30d" />
    {/* mai */}
    <ellipse cx="100" cy="92" rx="62" ry="62" fill="url(#kq-mai)" stroke="#fbbf24" strokeWidth="3" />
    <g fill="none" stroke="#78350f" strokeWidth="2.2" opacity="0.85">
      <polygon points="100,70 116,80 116,100 100,110 84,100 84,80" />
      <polygon points="100,38 116,48 116,68 100,70 84,68 84,48" />
      <polygon points="100,110 116,100 120,124 100,140 80,124 84,100" />
      <polygon points="84,80 84,100 62,108 48,92 56,72 70,66" />
      <polygon points="116,80 116,100 138,108 152,92 144,72 130,66" />
      <path d="M84,48 L66,50 L56,72" />
      <path d="M116,48 L134,50 L144,72" />
      <path d="M80,124 L64,132 M62,108 L64,132" />
      <path d="M120,124 L136,132 M138,108 L136,132" />
    </g>
    <text x="100" y="96" textAnchor="middle" fontSize="16" fill="#451a03" fontWeight="bold">☯</text>
  </svg>
);

const DongXu: React.FC<{ v: number; dangLac: boolean }> = ({ v, dangLac }) => (
  <div
    className={`w-14 h-14 rounded-full border-4 flex flex-col items-center justify-center shadow-xl transition-all duration-300 ${
      v === 3
        ? 'border-amber-300 bg-gradient-to-br from-yellow-300 via-amber-500 to-amber-700 text-slate-950'
        : 'border-yellow-700 bg-gradient-to-br from-amber-800 via-yellow-900 to-amber-950 text-amber-200'
    } ${dangLac ? 'animate-spin' : ''}`}
  >
    <div className="w-4 h-4 bg-slate-950 border border-amber-400/70 rounded-sm" />
    <span className="text-[10px] font-bold mt-0.5">{v === 3 ? 'Ngửa' : 'Sấp'}</span>
  </div>
);

export const IChingDivination: React.FC<IChingProps> = ({ initialQuestion = '', onSaveResult }) => {
  const [question, setQuestion] = useState(initialQuestion);
  useEffect(() => {
    if (initialQuestion) setQuestion(initialQuestion);
  }, [initialQuestion]);

  const [lines, setLines] = useState<IChingLine[]>([]);
  const [dangLac, setDangLac] = useState(false);
  const [xu, setXu] = useState<[number, number, number] | null>(null);
  const [result, setResult] = useState<IChingResult | null>(null);
  const [queBien, setQueBien] = useState<{ so: number; vachDoi: number[] } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const ketQuaRef = useRef<HTMLDivElement | null>(null);
  const dauTrangRef = useRef<HTMLDivElement | null>(null);
  const linesRef = useRef<IChingLine[]>([]);
  linesRef.current = lines;
  const dangLacRef = useRef(false);

  const [activePersonName, setActivePersonName] = useState<string>(() => {
    try {
      return getActiveDossierName() || '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    const dongBo = () => setActivePersonName(getActiveDossierName() || '');
    window.addEventListener('thien_co_cac_active_name_changed', dongBo);
    window.addEventListener('thien_co_cac_dossier_updated', dongBo);
    return () => {
      window.removeEventListener('thien_co_cac_active_name_changed', dongBo);
      window.removeEventListener('thien_co_cac_dossier_updated', dongBo);
    };
  }, []);

  const lapQue = async (du6: IChingLine[]) => {
    const { primaryNumber, changedNumber, changingLines } = castHexagram(du6);
    const info = HEXAGRAMS_MAP[primaryNumber];
    setQueBien(changedNumber ? { so: changedNumber, vachDoi: changingLines } : null);
    setLoadingAi(true);
    cuonToi(ketQuaRef);

    const haoDoi = loiHaoDoi(primaryNumber, changingLines);
    // Tầng 2 chỉ gửi lời Việt; nguyên văn chữ Hán giữ ở Tầng 1 (constants/haoTu.ts)
    const yHao = haoDoi.length ? ` Lời hào đổi: ${haoDoi.map((h) => `${h.vi}: ${h.y}`).join(' ')}` : '';
    const yQueBien = changedNumber
      ? ` Có vạch đổi ở vị trí ${changingLines.join(', ')} (đếm từ dưới lên), quẻ chuyển sang ${tenQue(changedNumber)}: ${HEXAGRAMS_MAP[changedNumber]?.meaning || ''}.`
      : '';
    const loiThay = await explainIChingWithGemini(
      question,
      info.name,
      du6.map((l) => l.value),
      info.meaning + yQueBien + yHao
    );
    setLoadingAi(false);

    const banGhi: IChingResult = {
      hexagramNumber: primaryNumber,
      name: info.name,
      meaning: info.meaning,
      originalJudgement: info.judgement,
      aiExplanation: locChuHanKhoiVanBan(loiThay),
      lines: du6,
      transformedHexagram: changedNumber
        ? { number: changedNumber, name: tenQue(changedNumber), meaning: HEXAGRAMS_MAP[changedNumber]?.meaning || '' }
        : undefined,
      timestamp: new Date().toLocaleString('vi-VN'),
      question: question || 'Hôm nay nên làm gì'
    };
    setResult(banGhi);
    cuonToi(ketQuaRef);

    luuQueHomNay({
      soQue: primaryNumber,
      tenQue: info.name,
      yNgan: info.meaning,
      cauHoi: question || 'Hôm nay tôi nên làm gì?',
    });

    onSaveResult({
      title: `Kim Quy chỉ lối: ${info.name}`,
      personName: activePersonName.trim() || 'Hữu Duyên Khách',
      summary: `Hỏi: "${question || 'Hôm nay nên làm gì'}" • ${info.meaning}`,
      fullContent: loiThay,
      type: 'iching'
    });
  };

  // Chạm (hoặc lắc máy) một lần: rùa lắc, nhả ba đồng xu, thêm một vạch
  const lacMotLan = () => {
    if (linesRef.current.length >= 6 || dangLacRef.current) return;
    dangLacRef.current = true;
    setDangLac(true);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(60); } catch {}
    }
    setTimeout(() => {
      const { vach, xu: baXu } = taoVach();
      setXu(baXu);
      const moi = [...linesRef.current, vach];
      setLines(moi);
      setDangLac(false);
      dangLacRef.current = false;
      if (moi.length === 6) lapQue(moi);
    }, 650);
  };

  const lacNhanh = () => {
    if (dangLacRef.current) return;
    const moi = [...linesRef.current];
    let cuoi: [number, number, number] = [3, 3, 2];
    while (moi.length < 6) {
      const { vach, xu: baXu } = taoVach();
      moi.push(vach);
      cuoi = baXu;
    }
    setXu(cuoi);
    setLines(moi);
    lapQue(moi);
  };

  // Lắc điện thoại cũng tính là một lần chạm (máy nào cho phép)
  const daXinLac = useRef(false);
  const xinQuyenLac = async () => {
    if (daXinLac.current) return;
    daXinLac.current = true;
    try {
      const DM: any = (window as any).DeviceMotionEvent;
      if (DM && typeof DM.requestPermission === 'function') await DM.requestPermission();
    } catch {}
  };
  useEffect(() => {
    let lanCuoi = 0;
    const khiLac = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const manh = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      const bayGio = Date.now();
      if (manh > 22 && bayGio - lanCuoi > 900) {
        lanCuoi = bayGio;
        lacMotLan();
      }
    };
    window.addEventListener('devicemotion', khiLac);
    return () => window.removeEventListener('devicemotion', khiLac);
  }, []);

  const hoiViecKhac = () => {
    setLines([]);
    setResult(null);
    setQueBien(null);
    setXu(null);
    setQuestion('');
    cuonToi(dauTrangRef);
  };

  const daXong = lines.length >= 6;

  return (
    <div ref={dauTrangRef} id="iching-divination" className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-4 sm:p-6 shadow-2xl scroll-mt-20">
      <style>{`
        @keyframes kimquyLac { 0%,100%{transform:rotate(0)} 20%{transform:rotate(-9deg) translateY(-4px)} 40%{transform:rotate(8deg)} 60%{transform:rotate(-6deg) translateY(-3px)} 80%{transform:rotate(5deg)} }
        @keyframes kimquyTho { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        .kimquy-lac{animation:kimquyLac .6s ease-in-out}
        .kimquy-tho{animation:kimquyTho 3.2s ease-in-out infinite}
      `}</style>

      <div className="text-center">
        <h2 className="font-mystic text-2xl font-bold text-amber-300">Kim Quy chỉ lối</h2>
        <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
          Nghĩ thầm điều muốn hỏi, rồi xoa mai rùa sáu lần.
          <br />
          Mỗi lần rùa thần nhả ba đồng xu, thành một vạch của quẻ.
        </p>
      </div>

      {/* Câu hỏi */}
      {!daXong && (
        <div className="mt-5">
          <label htmlFor="kimquy-hoi" className="block text-sm font-semibold text-amber-200 mb-2">Bạn muốn hỏi gì?</label>
          <input
            id="kimquy-hoi"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Hôm nay tôi nên làm gì?"
            className="w-full bg-slate-950/80 border border-amber-500/30 focus:border-amber-400 rounded-xl px-4 py-3 text-base text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <div className="flex flex-wrap gap-2 mt-2.5">
            {CAU_HOI_NHANH.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setQuestion(c)}
                className={`px-3 py-1.5 rounded-full text-[13px] border transition ${
                  question === c ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-950/60 border-slate-700 text-slate-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mai rùa và vạch quẻ */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => { xinQuyenLac(); lacMotLan(); }}
            disabled={daXong || dangLac}
            aria-label={`Xoa mai rùa, lần ${Math.min(lines.length + 1, 6)} trên 6`}
            className="rounded-full active:scale-95 transition disabled:opacity-90"
          >
            <MaiRua dangLac={dangLac} />
          </button>

          <div className="h-16 mt-1 flex items-center gap-3">
            {xu ? xu.map((v, i) => <DongXu key={i} v={v} dangLac={dangLac} />) : (
              <span className="text-sm text-slate-400">Ba đồng xu sẽ hiện ở đây</span>
            )}
          </div>

          <p className="mt-2 text-base font-semibold text-amber-200">
            {daXong ? 'Đủ sáu lần rồi' : dangLac ? 'Rùa thần đang lắc...' : `Chạm vào mai rùa (lần ${lines.length + 1}/6)`}
          </p>
          {!daXong && (
            <p className="text-[12.5px] text-slate-400 mt-1">Hoặc lắc nhẹ điện thoại</p>
          )}
          {!daXong && (
            <button type="button" onClick={lacNhanh} className="mt-2 text-[13px] text-purple-300 underline underline-offset-4">
              Vội thì xoa nhanh cả sáu lần
            </button>
          )}
        </div>

        <div className="bg-slate-950/70 border border-amber-500/20 rounded-2xl p-4">
          <p className="text-sm text-amber-300 font-semibold mb-2">Quẻ của bạn (xếp từ dưới lên)</p>
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => {
              const i = 5 - idx;
              const l = lines[i];
              if (!l) {
                return <div key={i} className="h-5 border border-dashed border-slate-700 rounded" />;
              }
              return (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1">
                    {l.isYang ? (
                      <div className={`h-5 rounded-sm ${l.isChanging ? 'bg-amber-300 shadow-md shadow-amber-300/50' : 'bg-amber-500/90'}`} />
                    ) : (
                      <div className="h-5 flex gap-4">
                        <div className={`flex-1 rounded-sm ${l.isChanging ? 'bg-purple-300 shadow-md shadow-purple-300/50' : 'bg-slate-400'}`} />
                        <div className={`flex-1 rounded-sm ${l.isChanging ? 'bg-purple-300 shadow-md shadow-purple-300/50' : 'bg-slate-400'}`} />
                      </div>
                    )}
                  </div>
                  <span className={`w-16 text-right text-[12px] ${l.isChanging ? 'text-amber-300 font-semibold' : 'text-slate-500'}`}>
                    {l.isChanging ? 'sắp đổi' : ''}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-[12px] text-slate-500 mt-3 leading-snug">Vạch sáng có chữ "sắp đổi" là chỗ việc đang chuyển.</p>
        </div>
      </div>

      {/* Kết quả */}
      <div ref={ketQuaRef} className="scroll-mt-20">
        {loadingAi && (
          <div className="mt-6 p-6 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex flex-col items-center gap-3 text-center">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-base text-amber-200 font-semibold">Thầy đang xem quẻ...</p>
          </div>
        )}

        {result && !loadingAi && (
          <div className="mt-6 p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-purple-950/40 to-slate-950 border-2 border-amber-400/50 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-amber-500/30 pb-3 mb-4">
              <div>
                <p className="text-[12.5px] text-slate-400">Rùa thần chỉ cho bạn quẻ</p>
                <h3 className="font-mystic text-xl sm:text-2xl font-bold text-amber-300">{result.name}</h3>
                <p className="text-sm text-purple-200 mt-1">{result.meaning}</p>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-[11.5px] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đã lưu vào Sổ
              </span>
            </div>

            <div className="p-3.5 bg-amber-500/10 border-l-4 border-amber-400 rounded-r-xl mb-4">
              <span className="text-[12px] font-bold text-amber-400 block mb-1">Ý lời quẻ theo Kinh Dịch</span>
              <p className="text-sm text-amber-100 leading-relaxed">{result.originalJudgement}</p>
            </div>

            {queBien && loiHaoDoi(result.hexagramNumber, queBien.vachDoi).length > 0 && (
              <div className="p-3.5 bg-sky-500/10 border-l-4 border-sky-400 rounded-r-xl mb-4">
                <span className="text-[12px] font-bold text-sky-300 block mb-1">Lời hào đang đổi</span>
                <ul className="space-y-2.5">
                  {loiHaoDoi(result.hexagramNumber, queBien.vachDoi).map((h) => (
                    <li key={h.vi} className="text-sm text-sky-50 leading-relaxed">
                      <strong className="text-sky-200">{h.vi}:</strong> {h.y}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {queBien && (
              <div className="p-3.5 bg-purple-500/10 border-l-4 border-purple-400 rounded-r-xl mb-4">
                <span className="text-[12px] font-bold text-purple-300 block mb-1">Việc đang chuyển dần sang</span>
                <p className="text-sm text-purple-100 leading-relaxed">
                  <strong>{tenQue(queBien.so)}</strong>: {HEXAGRAMS_MAP[queBien.so]?.meaning}
                </p>
              </div>
            )}

            <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Thầy bàn
            </h4>
            <div className="text-[15px] text-slate-200 leading-relaxed whitespace-pre-line bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              {result.aiExplanation}
            </div>

            <button
              type="button"
              onClick={hoiViecKhac}
              className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" /> Hỏi việc khác
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
