import { useSearchParams } from 'react-router-dom';
import Catalog from '../components/Catalog';
import { usePortalData } from '../context/PortalDataContext';

export default function CatalogPage() {
  const [searchParams] = useSearchParams();
  const { books } = usePortalData();

  const initialSearch = searchParams.get('q') || '';
  const filterCategory = searchParams.get('kategori') || 'semua';

  return (
    <Catalog
      filterCategory={filterCategory}
      initialSearch={initialSearch}
      customBooks={books}
    />
  );
}

