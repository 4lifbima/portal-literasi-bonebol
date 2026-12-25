import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';

const DataContext = createContext<any>(null);

export const DataProvider = ({ children }: { children: React.ReactNode }) => {
  const [books, setBooks] = useState<any[]>([]);
  const [libraries, setLibraries] = useState<any[]>([]);

  const fetchData = async () => {
    const { data: booksData } = await supabase.from('books').select('*').order('id', { ascending: false });
    const { data: libsData } = await supabase.from('libraries').select('*').order('id', { ascending: false });
    
    if (booksData) setBooks(booksData);
    if (libsData) setLibraries(libsData);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addBook = async (newBook: any) => {
    const { data, error } = await supabase.from('books').insert([newBook]).select();
    if (data) {
      setBooks([data[0], ...books]); 
    }
    if (error) console.error("Error tambah buku:", error.message);
  };

  const deleteBook = async (id: number) => {
    await supabase.from('books').delete().eq('id', id);
    setBooks(books.filter((b) => b.id !== id));
  };

  return (
    <DataContext.Provider value={{ books, addBook, deleteBook, libraries }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);