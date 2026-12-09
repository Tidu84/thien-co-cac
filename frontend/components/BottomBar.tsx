import React from 'react';
import { NavTab } from '../types';
import { House, BookOpen, MessageCircle, UserRound } from 'lucide-react';

interface BottomBarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAccount: () => void;
}

/** Thanh dưới cho điện thoại: 4 nút lớn, luôn nằm sẵn ở đáy màn hình. */
export const BottomBar: React.FC<BottomBarProps> = ({ currentTab, onSelectTab, onOpenAccount }) => {
  const nut = [
    { id: 'home' as NavTab, ten: 'Trang chính', Icon: House },
    { id: 'history' as NavTab, ten: 'Sổ của tôi', Icon: BookOpen },
    { id: 'guide' as NavTab, ten: 'Hỏi thầy', Icon: MessageCircle },
  ];
  return (
    <nav aria-label="Điều hướng chính" className="md:hidden fixed bottom-0 inset-x-0 z-40 flex justify-around bg-[#120d24]/95 backdrop-blur border-t border-slate-800 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {nut.map(({ id, ten, Icon }) => {
        const dangMo = currentTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            aria-current={dangMo ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 w-20 text-[11.5px] ${dangMo ? 'text-amber-300' : 'text-slate-400'}`}
          >
            <Icon className="w-5 h-5" />
            <span>{ten}</span>
          </button>
        );
      })}
      <button type="button" onClick={onOpenAccount} className="flex flex-col items-center gap-0.5 w-20 text-[11.5px] text-slate-400">
        <UserRound className="w-5 h-5" />
        <span>Tài khoản</span>
      </button>
    </nav>
  );
};
