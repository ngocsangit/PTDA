import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquareText, Send, Stethoscope } from 'lucide-react';
import { consultationApi } from '../../api/consultationApi';
import { medicineApi } from '../../api/medicineApi';
import { Button } from '../../components/Button';
import { Select, Textarea } from '../../components/Input';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { formatDateTime, QUESTION_STATUS_META } from '../../utils/format';

export default function ConsultationPage() {
  const { isAuthenticated, isCustomer } = useAuth();
  const [searchParams] = useSearchParams();
  const initialMedicineId = searchParams.get('medicineId') || '';
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [medicineId, setMedicineId] = useState(initialMedicineId);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    medicineApi
      .listPublic({ limit: 100, sort: 'name_asc' })
      .then((res) => setMedicines(res?.items || []))
      .catch(() => {});
  }, []);

  const loadMyQuestions = useCallback(async () => {
    if (!isCustomer) return;
    setLoadingList(true);
    try {
      const data = await consultationApi.listMine({ page, limit: 10 });
      setQuestions(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được lịch sử câu hỏi');
    } finally {
      setLoadingList(false);
    }
  }, [isCustomer, page, toast]);

  useEffect(() => {
    loadMyQuestions();
  }, [loadMyQuestions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập tài khoản khách hàng để gửi câu hỏi');
      return;
    }
    if (content.trim().length < 10) {
      toast.error('Nội dung câu hỏi cần ít nhất 10 ký tự');
      return;
    }

    setSubmitting(true);
    try {
      await consultationApi.createQuestion({
        content: content.trim(),
        medicineId: medicineId ? Number(medicineId) : null,
      });
      setContent('');
      toast.success('Đã gửi câu hỏi tư vấn. Dược sĩ sẽ phản hồi sớm');
      setPage(1);
      await loadMyQuestions();
    } catch (err) {
      toast.error(err.message || 'Gửi câu hỏi thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-900/8 bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#0052cc]">
            <Stethoscope className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
              Tư vấn & Hỏi đáp thuốc
            </h1>
            <p className="mt-1 text-[13px] text-[#64748b]">
              Đặt câu hỏi về cách dùng, tương tác hoặc lưu ý thuốc và theo dõi câu trả lời từ đội ngũ dược sĩ
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form gửi câu hỏi */}
        <section className="h-fit rounded-xl border border-slate-900/8 bg-white p-5 lg:col-span-5">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Gửi câu hỏi mới</h2>

          {!isAuthenticated ? (
            <div className="mt-4 rounded-xl bg-[#f8fafc] p-4 text-[13px] text-[#475569]">
              <p>Đăng nhập bằng tài khoản khách hàng để gửi câu hỏi tư vấn và xem lại giải đáp.</p>
              <div className="mt-3 flex gap-2">
                <Link to="/login" state={{ from: '/consultation' }}>
                  <Button size="sm">Đăng nhập</Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="sm">
                    Đăng ký
                  </Button>
                </Link>
              </div>
            </div>
          ) : !isCustomer ? (
            <div className="mt-4 rounded-xl bg-[#f8fafc] p-4 text-[13px] text-[#475569]">
              <p>Bạn đang đăng nhập bằng tài khoản Quản trị viên. Hãy trả lời câu hỏi trong cổng quản trị.</p>
              <Link to="/admin/consultations" className="mt-3 inline-block">
                <Button size="sm" variant="subtle">
                  Mở quản lý tư vấn
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <Select
                label="Thuốc liên quan (tùy chọn)"
                value={medicineId}
                onChange={(e) => setMedicineId(e.target.value)}
              >
                <option value="">Câu hỏi chung (không gắn thuốc cụ thể)</option>
                {medicines.map((med) => (
                  <option key={med.id} value={med.id}>
                    {med.code} — {med.name}
                  </option>
                ))}
              </Select>

              <Textarea
                label="Nội dung câu hỏi"
                required
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Ví dụ: Tôi có thể uống Paracetamol cùng lúc với thuốc ho được không?"
                hint="Tối thiểu 10 ký tự, tối đa 1000 ký tự"
              />

              <Button type="submit" loading={submitting} className="w-full">
                <Send className="h-4 w-4" strokeWidth={1.6} />
                Gửi câu hỏi tư vấn
              </Button>
            </form>
          )}
        </section>

        {/* Danh sách câu hỏi của tôi */}
        <section className="space-y-4 lg:col-span-7">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Lịch sử câu hỏi của bạn</h2>

          {!isCustomer ? (
            <EmptyState
              icon={MessageSquareText}
              title="Chưa hiển thị lịch sử hỏi đáp"
              description="Đăng nhập tài khoản khách hàng để xem các câu hỏi bạn đã gửi."
            />
          ) : loadingList ? (
            <Loading label="Đang tải câu hỏi..." />
          ) : questions.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="Bạn chưa gửi câu hỏi nào"
              description="Sử dụng biểu mẫu bên cạnh để gửi thắc mắc đầu tiên cho dược sĩ."
            />
          ) : (
            <div className="space-y-3.5">
              {questions.map((q) => {
                const statusMeta = QUESTION_STATUS_META[q.status] || QUESTION_STATUS_META.WAITING;
                return (
                  <article
                    key={q.id}
                    className="rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                      <span className="tabular-nums text-[12px] text-[#64748b]">
                        {formatDateTime(q.createdAt)}
                      </span>
                    </div>

                    {q.medicine && (
                      <Link
                        to={`/medicines/${q.medicine.id}`}
                        className="mt-2.5 inline-block rounded-md bg-[#f2f7ff] px-2.5 py-1 text-[12px] font-medium text-[#0047b3] hover:underline"
                      >
                        Thuốc: {q.medicine.name}
                      </Link>
                    )}

                    <p className="mt-2.5 text-[14px] leading-6 text-[#0f172a]">{q.content}</p>

                    {q.answers?.length > 0 && (
                      <div className="mt-4 space-y-2.5 border-t border-slate-900/8 pt-3.5">
                        {q.answers.map((ans) => (
                          <div key={ans.id} className="rounded-lg bg-[#f8fafc] p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                              <span className="font-semibold text-[#0047b3]">
                                {ans.responder?.fullName || 'Dược sĩ Pharmacity'}
                              </span>
                              <span className="tabular-nums text-[#64748b]">
                                {formatDateTime(ans.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-[13px] leading-6 text-[#334155]">{ans.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}

              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
