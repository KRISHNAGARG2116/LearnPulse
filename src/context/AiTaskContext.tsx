import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

export type AiTaskType = 'QUIZ' | 'SUMMARIZE' | 'CODE' | 'PLAN' | 'FLASHCARDS' | 'RAG' | 'TUTOR';
export type AiTaskStatus = 'idle' | 'running' | 'completed' | 'failed';

export interface AiTask<T = any> {
  id: string;
  type: AiTaskType;
  title: string;
  description?: string;
  status: AiTaskStatus;
  startTime: number;
  endTime?: number;
  targetUrl: string;
  result?: T;
  error?: string;
}

const getStorageKey = (): string => {
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      const id = parsed?.id || parsed?.email;
      if (id) return `learnpulse_ai_tasks_${id}`;
    }
  } catch {
    // ignore storage parse error
  }
  return 'learnpulse_ai_tasks_anon';
};

const loadStoredState = (): { tasks: Record<AiTaskType, AiTask | undefined>; activeTaskId: string | null } => {
  try {
    const raw = sessionStorage.getItem(getStorageKey());
    if (!raw) return { tasks: {} as any, activeTaskId: null };
    const parsed = JSON.parse(raw);
    const loadedTasks: Record<AiTaskType, AiTask | undefined> = parsed.tasks || {};
    // Any task that was 'running' when the page reloaded cannot resume its in-flight HTTP promise
    Object.keys(loadedTasks).forEach((k) => {
      const t = loadedTasks[k as AiTaskType];
      if (t && t.status === 'running') {
        loadedTasks[k as AiTaskType] = {
          ...t,
          status: 'failed',
          endTime: Date.now(),
          error: 'Page refreshed while task was running. Check saved history for completed results.',
        };
      }
    });
    return { tasks: loadedTasks, activeTaskId: parsed.activeTaskId || null };
  } catch {
    return { tasks: {} as any, activeTaskId: null };
  }
};

interface AiTaskContextValue {
  tasks: Record<AiTaskType, AiTask | undefined>;
  activeTask: AiTask | null;
  startTask: <T>(
    type: AiTaskType,
    title: string,
    targetUrl: string,
    action: () => Promise<T>,
    description?: string
  ) => Promise<T>;
  getTask: (type: AiTaskType) => AiTask | undefined;
  clearTask: (type: AiTaskType) => void;
  dismissNotification: () => void;
  isNotificationVisible: boolean;
}

const AiTaskContext = createContext<AiTaskContextValue | null>(null);

export const AiTaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = loadStoredState();
  const [tasks, setTasks] = useState<Record<AiTaskType, AiTask | undefined>>(initial.tasks);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(initial.activeTaskId);
  const [isNotificationVisible, setIsNotificationVisible] = useState<boolean>(
    Boolean(initial.activeTaskId && Object.values(initial.tasks).some((t) => t?.id === initial.activeTaskId))
  );

  // Persist tasks and activeTaskId to sessionStorage so status & results survive page refreshes
  useEffect(() => {
    try {
      sessionStorage.setItem(getStorageKey(), JSON.stringify({ tasks, activeTaskId }));
    } catch {
      // ignore quota errors
    }
  }, [tasks, activeTaskId]);

  // Use refs to avoid stale closure in asynchronous promise chains
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const startTask = useCallback(
    async <T,>(
      type: AiTaskType,
      title: string,
      targetUrl: string,
      action: () => Promise<T>,
      description?: string
    ): Promise<T> => {
      const taskId = `${type}-${Date.now()}`;
      const newTask: AiTask<T> = {
        id: taskId,
        type,
        title,
        description,
        status: 'running',
        startTime: Date.now(),
        targetUrl,
      };

      setTasks((prev) => ({ ...prev, [type]: newTask }));
      setActiveTaskId(taskId);
      setIsNotificationVisible(true);

      try {
        const result = await action();
        const completedTask: AiTask<T> = {
          ...newTask,
          status: 'completed',
          endTime: Date.now(),
          result,
        };

        setTasks((prev) => ({ ...prev, [type]: completedTask }));
        setIsNotificationVisible(true);
        return result;
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          'AI processing failed. Please check your request parameters and retry.';

        const failedTask: AiTask<T> = {
          ...newTask,
          status: 'failed',
          endTime: Date.now(),
          error: errorMessage,
        };

        setTasks((prev) => ({ ...prev, [type]: failedTask }));
        setIsNotificationVisible(true);
        throw err;
      }
    },
    []
  );

  const getTask = useCallback(
    (type: AiTaskType): AiTask | undefined => {
      return tasks[type];
    },
    [tasks]
  );

  const clearTask = useCallback((type: AiTaskType) => {
    setTasks((prev) => {
      const next = { ...prev };
      delete next[type];
      return next;
    });
  }, []);

  const dismissNotification = useCallback(() => {
    setIsNotificationVisible(false);
  }, []);

  const activeTask = activeTaskId
    ? Object.values(tasks).find((t) => t?.id === activeTaskId) || null
    : null;

  return (
    <AiTaskContext.Provider
      value={{
        tasks,
        activeTask,
        startTask,
        getTask,
        clearTask,
        dismissNotification,
        isNotificationVisible,
      }}
    >
      {children}
    </AiTaskContext.Provider>
  );
};

export const useAiTask = (): AiTaskContextValue => {
  const context = useContext(AiTaskContext);
  if (!context) {
    throw new Error('useAiTask must be used within an AiTaskProvider');
  }
  return context;
};
