import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const ChildContext = createContext(null);

// Wraps the parent tab layout. Loads all children once on mount,
// and keeps track of which one the parent is currently viewing.
export function ChildProvider({ children }) {
  const [students, setStudents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/parent/children')
      .then(({ data }) => {
        const list = data.students || [];
        setStudents(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load children.'))
      .finally(() => setLoading(false));
  }, []);

  const selectedChild = students.find((s) => s.id === selectedId) || null;

  return (
    <ChildContext.Provider
      value={{ students, selectedChild, selectedId, selectChild: setSelectedId, loading, error }}
    >
      {children}
    </ChildContext.Provider>
  );
}

export function useChild() {
  const ctx = useContext(ChildContext);
  if (!ctx) throw new Error('useChild must be used inside <ChildProvider>');
  return ctx;
}
