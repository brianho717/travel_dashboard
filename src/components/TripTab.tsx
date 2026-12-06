import {
  ArrowRight,
  Bus,
  Check,
  CreditCard,
  Edit3,
  ExternalLink,
  ListChecks,
  MapPin,
  PhoneCall,
  Plane,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TrainFront,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ChecklistItem, CityConfig, TransportLeg } from '../types';

interface TripTabProps {
  city: CityConfig;
  legs: TransportLeg[];
  onUpdateLeg: (updated: TransportLeg) => void;
  onResetLegs: () => void;
  todos: ChecklistItem[];
  onAddTodo: (text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  noteText: string;
  onChangeNote: (text: string) => void;
  todayDateStr: string;
}

function LegModeIcon({ mode }: { mode: TransportLeg['mode'] }) {
  if (mode === 'flight') return <Plane size={15} />;
  if (mode === 'train') return <TrainFront size={15} />;
  if (mode === 'bus') return <Bus size={15} />;
  return <MapPin size={15} />;
}

export function TripTab({
  city,
  legs,
  onUpdateLeg,
  onResetLegs,
  todos,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
  noteText,
  onChangeNote,
  todayDateStr,
}: TripTabProps) {
  const [newTodo, setNewTodo] = useState('');
  const [editingLeg, setEditingLeg] = useState<TransportLeg | null>(null);
  const [showAllLegs, setShowAllLegs] = useState(true);

  const visibleLegs = showAllLegs ? legs : legs.filter((l) => l.cityId === city.id);

  const handleSubmitTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTodo.trim();
    if (!trimmed) return;
    onAddTodo(trimmed);
    setNewTodo('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLeg) return;
    onUpdateLeg(editingLeg);
    setEditingLeg(null);
  };

  return (
    <>
      {/* City Survival & Christmas Market Cheat Sheet */}
      <section className="card" aria-label={`${city.nameZh} 城市生存與聖誕市集速查`}>
        <div className="card-header">
          <h1 className="card-title" style={{ fontSize: 17 }}>
            <Sparkles size={17} />
            <span>{city.nameZh} 速查攻略</span>
          </h1>
          <span className="card-subtitle">{city.nameEn}</span>
        </div>

        <div className="cheat-list">
          <div className="cheat-row">
            <div className="cheat-label">
              <TrainFront size={13} /> 主要車站與市內交通
            </div>
            <p className="cheat-body">
              <strong>{city.cheatSheet.stationName}</strong>
              <br />
              必裝 App：{city.cheatSheet.transitApp}
              <br />
              {city.cheatSheet.transitTip}
            </p>
          </div>

          <div className="cheat-row">
            <div className="cheat-label">
              <Sparkles size={13} /> {city.cheatSheet.christmasMarket.name}
            </div>
            <p className="cheat-body">
              開放參考：{city.cheatSheet.christmasMarket.hours}
              <br />
              {city.cheatSheet.christmasMarket.highlight}
            </p>
          </div>

          <div className="cheat-row">
            <div className="cheat-label">
              <CreditCard size={13} /> 付款與小費禮儀
            </div>
            <p className="cheat-body">
              {city.cheatSheet.paymentTip}
              <br />
              小費：{city.cheatSheet.tippingTip}
            </p>
          </div>

          <div className="cheat-row">
            <div className="cheat-label" style={{ color: 'var(--accent-alert)' }}>
              <ShieldAlert size={13} /> 緊急求助熱線（點擊即可撥打）
            </div>
            <div className="emergency-bar">
              <a href={`tel:${city.cheatSheet.emergency.police.split(' ')[0]}`} className="emergency-pill">
                <span>報警</span>
                <strong className="mono">{city.cheatSheet.emergency.police}</strong>
              </a>
              <a href={`tel:${city.cheatSheet.emergency.medical.split(' ')[0]}`} className="emergency-pill">
                <span>急救</span>
                <strong className="mono">{city.cheatSheet.emergency.medical}</strong>
              </a>
              <a href="tel:+8521868" className="emergency-pill">
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                  <PhoneCall size={10} /> 入境處求助
                </span>
                <strong className="mono">1868</strong>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Personal Checklist & Notes per City */}
      <section className="card" aria-label={`${city.nameZh} 個人清單與筆記`}>
        <div className="card-header">
          <h2 className="card-title">
            <ListChecks size={16} />
            <span>{city.nameZh} 備忘清單與筆記</span>
          </h2>
          <span className="card-subtitle mono">
            {todos.filter((t) => t.done).length}/{todos.length} 完成
          </span>
        </div>

        <form className="todo-form" onSubmit={handleSubmitTodo}>
          <input
            id="input-new-todo"
            type="text"
            className="text-input"
            placeholder={`新增 ${city.nameZh} 待辦、餐廳或訂票提醒...`}
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
          />
          <button id="btn-add-todo" type="submit" className="primary-btn" aria-label="新增待辦">
            <Plus size={16} />
          </button>
        </form>

        <div className="todo-list">
          {todos.map((item) => (
            <div key={item.id} className="todo-item">
              <button
                type="button"
                className={`todo-check${item.done ? ' done' : ''}`}
                onClick={() => onToggleTodo(item.id)}
                aria-label={item.done ? '標記為未完成' : '標記為已完成'}
              >
                {item.done && <Check size={13} />}
              </button>
              <span
                className={`todo-text${item.done ? ' done' : ''}`}
                onClick={() => onToggleTodo(item.id)}
              >
                {item.text}
              </span>
              <button
                type="button"
                className="todo-del"
                onClick={() => onDeleteTodo(item.id)}
                aria-label="刪除待辦"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <label className="field-label" htmlFor="city-note-area" style={{ display: 'block', marginTop: 12 }}>
          自由筆記（酒店地址、訂位編號、手信清單 — 自動儲存於手機）
        </label>
        <textarea
          id="city-note-area"
          className="note-textarea"
          placeholder={`記下 ${city.nameZh} 酒店地址、車站寄存位置或心水餐廳...`}
          value={noteText}
          onChange={(e) => onChangeNote(e.target.value)}
        />
      </section>

      {/* Full Dec 9–20 Transport Timeline (Editable on Mobile) */}
      <section className="card" aria-label="12月9日至20日完整交通行程">
        <div className="card-header">
          <div>
            <h2 className="card-title">12/9 – 12/20 航班・鐵路・巴士時間軸</h2>
            <div className="card-subtitle">點「編輯」可隨時修改時間或備註</div>
          </div>
          <button
            id="btn-reset-legs"
            type="button"
            className="link-action"
            onClick={onResetLegs}
            title="還原預設行程"
          >
            <RotateCcw size={13} /> 重設
          </button>
        </div>

        <div className="filter-row" style={{ marginBottom: 10 }}>
          <button
            id="legs-filter-all"
            type="button"
            className={`pill-toggle${showAllLegs ? ' active' : ''}`}
            onClick={() => setShowAllLegs(true)}
          >
            全部 9 段 ({legs.length})
          </button>
          <button
            id="legs-filter-city"
            type="button"
            className={`pill-toggle${!showAllLegs ? ' active' : ''}`}
            onClick={() => setShowAllLegs(false)}
          >
            只看 {city.nameZh}
          </button>
        </div>

        <div className="cheat-list">
          {visibleLegs.map((leg) => {
            const isTodayOrNext = leg.date === todayDateStr || leg.cityId === city.id;
            return (
              <div key={leg.id} className={`leg-card${isTodayOrNext ? ' highlight' : ''}`}>
                <div className="leg-header">
                  <div className="leg-code-wrap">
                    <span className="leg-icon-box">
                      <LegModeIcon mode={leg.mode} />
                    </span>
                    <div>
                      <div className="leg-code mono">{leg.code}</div>
                      <div className="card-subtitle">{leg.titleZh}</div>
                    </div>
                  </div>
                  <div className="leg-date mono">
                    {leg.date.slice(5).replace('-', '/')}
                    {leg.time ? ` ${leg.time}` : ''}
                  </div>
                </div>

                <div className="leg-route">
                  <span>{leg.from}</span>
                  <ArrowRight size={14} />
                  <span>{leg.to}</span>
                </div>

                {leg.notes && <p className="leg-notes">{leg.notes}</p>}

                <div className="leg-actions">
                  <a
                    href={leg.statusUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-chip"
                  >
                    {leg.statusLabel} <ExternalLink size={12} />
                  </a>
                  {leg.secondaryUrl && leg.secondaryLabel && (
                    <a
                      href={leg.secondaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-chip secondary"
                    >
                      {leg.secondaryLabel} <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    id={`btn-edit-${leg.id}`}
                    type="button"
                    className="btn-chip secondary"
                    onClick={() => setEditingLeg({ ...leg })}
                  >
                    <Edit3 size={12} /> 編輯
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inline Mobile Modal Sheet for Editing Any Transport Leg */}
      {editingLeg && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="編輯交通班次">
          <form className="modal-sheet" onSubmit={handleSaveEdit}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2 className="card-title">編輯班次：{editingLeg.code}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setEditingLeg(null)}
                aria-label="關閉編輯視窗"
              >
                <X size={16} />
              </button>
            </div>

            <div className="field-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="edit-leg-date">
                  日期
                </label>
                <input
                  id="edit-leg-date"
                  type="date"
                  className="text-input mono"
                  value={editingLeg.date}
                  onChange={(e) => setEditingLeg({ ...editingLeg, date: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="edit-leg-time">
                  出發時間
                </label>
                <input
                  id="edit-leg-time"
                  type="time"
                  className="text-input mono"
                  value={editingLeg.time ?? ''}
                  onChange={(e) => setEditingLeg({ ...editingLeg, time: e.target.value })}
                />
              </div>
            </div>

            <div className="field-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="edit-leg-from">
                  出發地 / 車站
                </label>
                <input
                  id="edit-leg-from"
                  type="text"
                  className="text-input"
                  value={editingLeg.from}
                  onChange={(e) => setEditingLeg({ ...editingLeg, from: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="edit-leg-to">
                  目的地 / 車站
                </label>
                <input
                  id="edit-leg-to"
                  type="text"
                  className="text-input"
                  value={editingLeg.to}
                  onChange={(e) => setEditingLeg({ ...editingLeg, to: e.target.value })}
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-leg-notes">
                備註（月台、座位、訂票編號）
              </label>
              <textarea
                id="edit-leg-notes"
                className="note-textarea"
                style={{ marginTop: 0 }}
                value={editingLeg.notes ?? ''}
                onChange={(e) => setEditingLeg({ ...editingLeg, notes: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-chip secondary"
                style={{ flex: 1, justifyContent: 'center', padding: 11 }}
                onClick={() => setEditingLeg(null)}
              >
                取消
              </button>
              <button id="btn-save-leg" type="submit" className="primary-btn" style={{ flex: 2 }}>
                儲存修改
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
