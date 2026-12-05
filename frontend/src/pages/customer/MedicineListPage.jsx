import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Pill, RotateCcw, Search } from 'lucide-react';
import { categoryApi } from '../../api/categoryApi';
import { medicineApi } from '../../api/medicineApi';
import { Button } from '../../components/Button';
import { Input, Select } from '../../components/Input';
import { EmptyState, Loading } from '../../components/Loading';
import { MedicineCard } from '../../components/MedicineCard';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { SEED_BRANDS, SEED_CATEGORIES, SEED_MEDICINES } from '../../mocks/seedCatalog';

export default function MedicineListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const keywordParam = searchParams.get('keyword') || '';
  const categoryIdParam = searchParams.get('categoryId') || '';
  const brandIdParam = searchParams.get('brandId') || '';
  const isPrescriptionParam = searchParams.get('isPrescription') || '';
  const inStockParam = searchParams.get('inStock') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const sortParam = searchParams.get('sort') || 'newest';
  const pageParam = Number(searchParams.get('page') || 1);

  const [localKeyword, setLocalKeyword] = useState(keywordParam);
  const [localMinPrice, setLocalMinPrice] = useState(minPriceParam);
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPriceParam);

  useEffect(() => {
    setLocalKeyword(keywordParam);
    setLocalMinPrice(minPriceParam);
    setLocalMaxPrice(maxPriceParam);
  }, [keywordParam, minPriceParam, maxPriceParam]);

  useEffect(() => {
    Promise.all([categoryApi.listPublic(), medicineApi.listBrands()])
      .then(([cats, brandList]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setBrands(Array.isArray(brandList) ? brandList : []);
      })
      .catch(() => {
        setCategories(SEED_CATEGORIES);
        setBrands(SEED_BRANDS);
      });
  }, []);

  const fetchMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pageParam,
        limit: 12,
        sort: sortParam,
      };
      if (keywordParam) params.keyword = keywordParam;
      if (categoryIdParam) params.categoryId = categoryIdParam;
      if (brandIdParam) params.brandId = brandIdParam;
      if (isPrescriptionParam) params.isPrescription = isPrescriptionParam;
      if (inStockParam) params.inStock = inStockParam;
      if (minPriceParam) params.minPrice = minPriceParam;
      if (maxPriceParam) params.maxPrice = maxPriceParam;

      const data = await medicineApi.listPublic(params);
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      if (!err.status || err.status >= 500) {
        const filtered = SEED_MEDICINES.filter((m) => {
          if (keywordParam) {
            const q = keywordParam.toLowerCase();
            if (
              !m.name.toLowerCase().includes(q) &&
              !m.activeIngredient.toLowerCase().includes(q) &&
              !m.code.toLowerCase().includes(q)
            ) {
              return false;
            }
          }
          if (categoryIdParam && String(m.category?.id) !== categoryIdParam) return false;
          if (brandIdParam && String(m.brand?.id) !== brandIdParam) return false;
          if (isPrescriptionParam && String(m.isPrescription) !== isPrescriptionParam) return false;
          if (inStockParam && String(m.inStock) !== inStockParam) return false;
          if (minPriceParam && m.price < Number(minPriceParam)) return false;
          if (maxPriceParam && m.price > Number(maxPriceParam)) return false;
          return true;
        });
        setItems(filtered);
        setPagination({ page: 1, limit: 12, total: filtered.length, totalPages: 1 });
      } else {
        toast.error(err.message || 'Không tải được danh sách thuốc');
      }
    } finally {
      setLoading(false);
    }
  }, [
    pageParam,
    sortParam,
    keywordParam,
    categoryIdParam,
    brandIdParam,
    isPrescriptionParam,
    inStockParam,
    minPriceParam,
    maxPriceParam,
    toast,
  ]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === undefined || v === null) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (resetPage) next.set('page', '1');
    setSearchParams(next);
  };

  const applyPriceAndKeyword = (e) => {
    e.preventDefault();
    if (localMinPrice && localMaxPrice && Number(localMinPrice) > Number(localMaxPrice)) {
      toast.error('Giá từ phải nhỏ hơn hoặc bằng giá đến');
      return;
    }
    updateParams({
      keyword: localKeyword.trim(),
      minPrice: localMinPrice.trim(),
      maxPrice: localMaxPrice.trim(),
    });
  };

  const resetAll = () => {
    setLocalKeyword('');
    setLocalMinPrice('');
    setLocalMaxPrice('');
    setSearchParams({});
  };

  const activeCategoryName = categories.find((c) => String(c.id) === categoryIdParam)?.name;

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            {activeCategoryName || 'Danh mục thuốc'}
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Tìm kiếm hỗ trợ cả tiếng Việt có dấu và không dấu theo tên thuốc, hoạt chất hoặc mã thuốc
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Select
            aria-label="Sắp xếp"
            value={sortParam}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="min-w-[190px]"
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
            <option value="name_asc">Tên A – Z</option>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        {/* Cột bộ lọc bên trái */}
        <aside className="h-fit rounded-xl border border-slate-900/8 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0f172a]">
              <Filter className="h-4 w-4 text-[#0052cc]" strokeWidth={1.6} />
              <span>Bộ lọc tìm kiếm</span>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="ui-transition inline-flex items-center gap-1 text-[12px] font-medium text-[#0052cc] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại
            </button>
          </div>

          <form onSubmit={applyPriceAndKeyword} className="space-y-4">
            <Input
              label="Từ khóa"
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.6} />}
              value={localKeyword}
              onChange={(e) => setLocalKeyword(e.target.value)}
              maxLength={100}
              placeholder="Ví dụ: paracetamol, TH001"
            />

            <Select
              label="Nhóm thuốc"
              value={categoryIdParam}
              onChange={(e) => updateParams({ categoryId: e.target.value })}
            >
              <option value="">Tất cả nhóm thuốc</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>

            <Select
              label="Thương hiệu"
              value={brandIdParam}
              onChange={(e) => updateParams({ brandId: e.target.value })}
            >
              <option value="">Tất cả thương hiệu</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name} ({brand.country})
                </option>
              ))}
            </Select>

            <Select
              label="Phân loại kê đơn"
              value={isPrescriptionParam}
              onChange={(e) => updateParams({ isPrescription: e.target.value })}
            >
              <option value="">Tất cả</option>
              <option value="false">Thuốc không kê đơn</option>
              <option value="true">Thuốc kê đơn</option>
            </Select>

            <Select
              label="Tình trạng kho"
              value={inStockParam}
              onChange={(e) => updateParams({ inStock: e.target.value })}
            >
              <option value="">Tất cả</option>
              <option value="true">Còn hàng</option>
              <option value="false">Hết hàng</option>
            </Select>

            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label="Giá từ (đ)"
                type="number"
                min="0"
                step="1"
                value={localMinPrice}
                onChange={(e) => setLocalMinPrice(e.target.value)}
                placeholder="0"
              />
              <Input
                label="Đến (đ)"
                type="number"
                min="0"
                step="1"
                value={localMaxPrice}
                onChange={(e) => setLocalMaxPrice(e.target.value)}
                placeholder="500000"
              />
            </div>

            <Button type="submit" variant="subtle" className="w-full">
              Áp dụng lọc
            </Button>
          </form>
        </aside>

        {/* Kết quả */}
        <div className="min-w-0 space-y-5">
          {loading ? (
            <Loading label="Đang lọc sản phẩm..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Pill}
              title="Không tìm thấy thuốc phù hợp"
              description="Thử thay đổi từ khóa không dấu/có dấu hoặc đặt lại bộ lọc danh mục."
              action={
                <Button variant="secondary" onClick={resetAll}>
                  Xem tất cả thuốc
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((medicine) => (
                  <MedicineCard key={medicine.id} medicine={medicine} />
                ))}
              </div>
              <Pagination
                pagination={pagination}
                onPageChange={(nextPage) => updateParams({ page: nextPage }, false)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
