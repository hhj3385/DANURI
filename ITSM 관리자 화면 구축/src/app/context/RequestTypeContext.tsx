import React, { createContext, useContext, useState, useCallback } from 'react';
import { REQUEST_TYPE_TREE, RequestTypeDefinition, RequestSubType } from '../data/mockData';

export interface EditableRequestType extends RequestTypeDefinition {
  subTypes: RequestSubType[];
}

interface RequestTypeContextValue {
  typeTree: EditableRequestType[];

  /* 유형(1depth) */
  addType:    (label: string, color: string, iconColor: string) => void;
  removeType: (label: string) => void;
  updateType: (label: string, patch: Partial<Omit<EditableRequestType, 'subTypes'>>) => void;

  /* 세부유형(2depth) */
  addSubType:    (typeLabel: string, sub: RequestSubType) => void;
  removeSubType: (typeLabel: string, subLabel: string) => void;
  updateSubType: (typeLabel: string, subLabel: string, patch: Partial<RequestSubType>) => void;
  moveSubType:   (typeLabel: string, fromIdx: number, toIdx: number) => void;
}

const RequestTypeContext = createContext<RequestTypeContextValue | null>(null);

export function RequestTypeProvider({ children }: { children: React.ReactNode }) {
  const [typeTree, setTypeTree] = useState<EditableRequestType[]>(
    REQUEST_TYPE_TREE.map(t => ({ ...t, subTypes: t.subTypes.map(s => ({ ...s })) }))
  );

  const addType = useCallback((label: string, color: string, iconColor: string) => {
    setTypeTree(prev => [...prev, { label, color, iconColor, subTypes: [] }]);
  }, []);

  const removeType = useCallback((label: string) => {
    setTypeTree(prev => prev.filter(t => t.label !== label));
  }, []);

  const updateType = useCallback((label: string, patch: Partial<Omit<EditableRequestType, 'subTypes'>>) => {
    setTypeTree(prev => prev.map(t => t.label === label ? { ...t, ...patch } : t));
  }, []);

  const addSubType = useCallback((typeLabel: string, sub: RequestSubType) => {
    setTypeTree(prev => prev.map(t =>
      t.label === typeLabel ? { ...t, subTypes: [...t.subTypes, sub] } : t
    ));
  }, []);

  const removeSubType = useCallback((typeLabel: string, subLabel: string) => {
    setTypeTree(prev => prev.map(t =>
      t.label === typeLabel
        ? { ...t, subTypes: t.subTypes.filter(s => s.label !== subLabel) }
        : t
    ));
  }, []);

  const updateSubType = useCallback((typeLabel: string, subLabel: string, patch: Partial<RequestSubType>) => {
    setTypeTree(prev => prev.map(t =>
      t.label === typeLabel
        ? { ...t, subTypes: t.subTypes.map(s => s.label === subLabel ? { ...s, ...patch } : s) }
        : t
    ));
  }, []);

  const moveSubType = useCallback((typeLabel: string, fromIdx: number, toIdx: number) => {
    setTypeTree(prev => prev.map(t => {
      if (t.label !== typeLabel) return t;
      const arr = [...t.subTypes];
      const [item] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, item);
      return { ...t, subTypes: arr };
    }));
  }, []);

  return (
    <RequestTypeContext.Provider value={{
      typeTree,
      addType, removeType, updateType,
      addSubType, removeSubType, updateSubType, moveSubType,
    }}>
      {children}
    </RequestTypeContext.Provider>
  );
}

export function useRequestTypes() {
  const ctx = useContext(RequestTypeContext);
  if (!ctx) throw new Error('useRequestTypes must be used within RequestTypeProvider');
  return ctx;
}
