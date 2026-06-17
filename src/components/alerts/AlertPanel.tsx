import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import type { Alert, ActionTask } from '../../types';
import { FACILITIES, TASK_TYPES, TASK_STATUSES } from '../../types';
import { SeverityBadge } from '../common/Badge';
import { FormField, Input, Select, Button } from '../common/FormField';
import { formatDate } from '../../utils/dateUtils';
import { taskRepository } from '../../repositories/historyRepository';

interface AlertPanelProps {
  alerts: Alert[];
  tasks: ActionTask[];
  onTasksChange: (tasks: ActionTask[]) => void;
}

export const AlertPanel = ({ alerts, tasks, onTasksChange }: AlertPanelProps) => {
  const [activeSection, setActiveSection] = useState<'alerts' | 'tasks'>('alerts');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [form, setForm] = useState({ task_type: TASK_TYPES[0] as string, task_title: '', facility: '', due_date: '', assigned_to: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const highAlerts = alerts.filter(a => a.severity === 'high');
  const mediumAlerts = alerts.filter(a => a.severity === 'medium');
  const lowAlerts = alerts.filter(a => a.severity === 'low');

  const pendingTasks = tasks.filter(t => t.status !== '対応完了');
  const overdueTasks = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== '対応完了');

  const saveTask = async () => {
    if (!form.task_title.trim()) { alert('タスク名を入力してください'); return; }
    setSaving(true);
    try {
      const newTask = await taskRepository.create({
        vehicle_id: null,
        facility: form.facility || null,
        task_type: form.task_type as ActionTask['task_type'],
        task_title: form.task_title,
        due_date: form.due_date || null,
        status: '未対応',
        assigned_to: form.assigned_to || null,
        notes: form.notes || null,
      });
      onTasksChange([...tasks, newTask]);
      setForm({ task_type: TASK_TYPES[0], task_title: '', facility: '', due_date: '', assigned_to: '', notes: '' });
      setShowTaskForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const updateTaskStatus = async (id: string, status: ActionTask['status']) => {
    const updated = await taskRepository.update(id, { status });
    onTasksChange(tasks.map(t => t.id === id ? updated : t));
  };

  const deleteTask = async (id: string) => {
    if (!confirm('このタスクを削除しますか？')) return;
    await taskRepository.delete(id);
    onTasksChange(tasks.filter(t => t.id !== id));
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ヘッダー */}
      <div className="px-3 pt-3 pb-2 border-b border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-800">アラート・タスク</h2>
        </div>

        {/* サマリー */}
        <div className="grid grid-cols-2 gap-1.5 mb-2">
          <div className={`flex items-center gap-1.5 p-2 rounded-lg cursor-pointer ${highAlerts.length > 0 ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`} onClick={() => setActiveSection('alerts')}>
            <AlertTriangle size={14} className={highAlerts.length > 0 ? 'text-red-500' : 'text-gray-400'} />
            <div>
              <div className={`text-lg font-bold leading-none ${highAlerts.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>{highAlerts.length}</div>
              <div className="text-xs text-gray-500">高アラート</div>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 p-2 rounded-lg cursor-pointer ${overdueTasks.length > 0 ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`} onClick={() => setActiveSection('tasks')}>
            <Clock size={14} className={overdueTasks.length > 0 ? 'text-orange-500' : 'text-gray-400'} />
            <div>
              <div className={`text-lg font-bold leading-none ${overdueTasks.length > 0 ? 'text-orange-600' : 'text-gray-400'}`}>{overdueTasks.length}</div>
              <div className="text-xs text-gray-500">期限切れタスク</div>
            </div>
          </div>
        </div>

        {/* タブ */}
        <div className="flex gap-1">
          <button
            onClick={() => setActiveSection('alerts')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors ${activeSection === 'alerts' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            アラート ({alerts.length})
          </button>
          <button
            onClick={() => setActiveSection('tasks')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors ${activeSection === 'tasks' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            タスク ({pendingTasks.length})
          </button>
        </div>
      </div>

      {/* コンテンツ */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {activeSection === 'alerts' ? (
          <AlertList highAlerts={highAlerts} mediumAlerts={mediumAlerts} lowAlerts={lowAlerts} />
        ) : (
          <div>
            {/* タスク追加ボタン */}
            <div className="flex justify-end px-3 py-2 border-b border-gray-100">
              <Button size="sm" onClick={() => setShowTaskForm(!showTaskForm)}>
                <Plus size={13} /> タスクを追加
              </Button>
            </div>

            {/* タスク追加フォーム */}
            {showTaskForm && (
              <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
                <div className="space-y-2">
                  <FormField label="タスク種別">
                    <Select value={form.task_type} onChange={e => setForm(p => ({ ...p, task_type: e.target.value }))}>
                      {TASK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </FormField>
                  <FormField label="タスク名">
                    <Input value={form.task_title} onChange={e => setForm(p => ({ ...p, task_title: e.target.value }))} placeholder="例：ハイエース1号車 車検予約" />
                  </FormField>
                  <FormField label="施設">
                    <Select value={form.facility} onChange={e => setForm(p => ({ ...p, facility: e.target.value }))}>
                      <option value="">未設定</option>
                      {FACILITIES.map(f => <option key={f} value={f}>{f}</option>)}
                    </Select>
                  </FormField>
                  <FormField label="対応期限">
                    <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
                  </FormField>
                  <FormField label="担当者">
                    <Input value={form.assigned_to} onChange={e => setForm(p => ({ ...p, assigned_to: e.target.value }))} />
                  </FormField>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button size="sm" onClick={saveTask} loading={saving}>追加</Button>
                  <Button size="sm" variant="secondary" onClick={() => setShowTaskForm(false)}>キャンセル</Button>
                </div>
              </div>
            )}

            {/* タスクリスト */}
            <TaskList tasks={pendingTasks} onStatusChange={updateTaskStatus} onDelete={deleteTask} />
          </div>
        )}
      </div>
    </div>
  );
};

const AlertList = ({ highAlerts, mediumAlerts, lowAlerts }: { highAlerts: Alert[]; mediumAlerts: Alert[]; lowAlerts: Alert[] }) => {
  const [showLow, setShowLow] = useState(false);

  return (
    <div className="divide-y divide-gray-50">
      {highAlerts.length === 0 && mediumAlerts.length === 0 && (
        <div className="flex flex-col items-center justify-center h-24 text-gray-400">
          <CheckCircle2 size={24} className="mb-1 text-green-400" />
          <p className="text-xs">重要なアラートはありません</p>
        </div>
      )}
      {highAlerts.map(a => <AlertItem key={a.id} alert={a} />)}
      {mediumAlerts.map(a => <AlertItem key={a.id} alert={a} />)}
      {lowAlerts.length > 0 && (
        <div>
          <button
            onClick={() => setShowLow(!showLow)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs text-gray-500 hover:bg-gray-50"
          >
            <span>低優先アラート（{lowAlerts.length}件）</span>
            {showLow ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          {showLow && lowAlerts.map(a => <AlertItem key={a.id} alert={a} />)}
        </div>
      )}
    </div>
  );
};

const AlertItem = ({ alert: a }: { alert: Alert }) => {
  const severityConfig = {
    high: { bg: 'bg-red-50', border: 'border-l-red-500', icon: 'text-red-500' },
    medium: { bg: 'bg-amber-50', border: 'border-l-amber-500', icon: 'text-amber-500' },
    low: { bg: 'bg-blue-50', border: 'border-l-blue-400', icon: 'text-blue-400' },
  }[a.severity];

  return (
    <div className={`px-3 py-2.5 border-l-2 ${severityConfig.bg} ${severityConfig.border}`}>
      <div className="flex items-start gap-2">
        <AlertTriangle size={13} className={`mt-0.5 flex-shrink-0 ${severityConfig.icon}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-gray-900">{a.title}</span>
            <SeverityBadge severity={a.severity} />
          </div>
          <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{a.description}</p>
          {a.related_date && (
            <p className="text-xs text-gray-400 mt-0.5">{formatDate(a.related_date)}</p>
          )}
        </div>
      </div>
    </div>
  );
};

const TaskList = ({ tasks, onStatusChange, onDelete }: { tasks: ActionTask[]; onStatusChange: (id: string, status: ActionTask['status']) => void; onDelete: (id: string) => void }) => {
  const sorted = [...tasks].sort((a, b) => {
    if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
    if (a.due_date) return -1;
    if (b.due_date) return 1;
    return 0;
  });

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-24 text-gray-400">
        <CheckCircle2 size={24} className="mb-1 text-green-400" />
        <p className="text-xs">未対応のタスクはありません</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {sorted.map(t => {
        const isOverdue = t.due_date && new Date(t.due_date) < new Date();
        return (
          <div key={t.id} className={`px-3 py-2.5 ${isOverdue ? 'bg-red-50' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className={`text-xs font-medium ${isOverdue ? 'text-red-700' : 'text-gray-900'}`}>{t.task_title}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                    t.status === '未対応' ? 'bg-red-100 text-red-700' :
                    t.status === '確認中' ? 'bg-yellow-100 text-yellow-700' :
                    t.status === '予約済み' ? 'bg-blue-100 text-blue-700' :
                    t.status === '対応完了' ? 'bg-green-100 text-green-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{t.status}</span>
                </div>
                <div className="text-xs text-gray-500 space-x-2">
                  {t.facility && <span>📍{t.facility}</span>}
                  {t.assigned_to && <span>👤{t.assigned_to}</span>}
                  {t.due_date && <span className={isOverdue ? 'text-red-600 font-medium' : ''}>📅{formatDate(t.due_date)}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <select
                  value={t.status}
                  onChange={e => onStatusChange(t.id, e.target.value as ActionTask['status'])}
                  className="text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none"
                >
                  {TASK_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={() => onDelete(t.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
                  ×
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
