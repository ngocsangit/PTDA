import { useCallback, useEffect, useState } from 'react';
import { MessageSquareReply, Search } from 'lucide-react';
import { consultationApi } from '../../api/consultationApi';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { formatDateTime, QUESTION_STATUS_META } from '../../utils/format';

export default function ConsultationManagePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [replyModal, setReplyModal] = useState({ open: false, question: null });
  const [answerContent, setAnswerContent] = useState('');
  const [sending, setSending] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await consultationApi.listAdmin({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được câu hỏi tư vấn');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, keyword, toast]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const handleSendAnswer = async (e) => {
    e.preventDefault();
    if (!replyModal.question) return;
    if (answerContent.trim().length < 5) {
      toast.error('Nội dung trả lời cần ít nhất 5 ký tự');
      return;
    }
    setSending(true);
    try {
      await consultationApi.answer(replyModal.question.id, answerContent.trim());
      toast.success('Đã gửi câu trả lời cho khách hàng');
      setReplyModal({ open: false, question: null });
      setAnswerContent('');
      await loadQuestions();
    } catch (err) {
      toast.error(err.message || 'Gửi trả lời thất bại');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Quản lý hỏi đáp tư vấn
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Xem các câu hỏi của khách hàng theo từng sản phẩm thuốc và phản hồi trực tuyến
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="Nội dung câu hỏi hoặc tên khách hàng..."
        />
        <Select
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="WAITING">Đang chờ trả lời</option>
          <option value="ANSWERED">Đã giải đáp</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải câu hỏi..." />
      ) : items.length === 0 ? (
        <EmptyState title="Không có câu hỏi phù hợp" />
      ) : (
        <div className="space-y-3.5">
          {items.map((q) => {
            const meta = QUESTION_STATUS_META[q.status] || QUESTION_STATUS_META.WAITING;
            return (
              <article
                key={q.id}
                className="rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge label={meta.label} tone={meta.tone} />
                    <span className="text-[13px] font-medium text-[#0f172a]">
                      {q.customer?.fullName}
                    </span>
                    {q.medicine && (
                      <span className="rounded-md bg-[#e8f1ff] px-2 py-0.5 text-[12px] font-medium text-[#0047b3]">
                        {q.medicine.name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums text-[12px] text-[#64748b]">
                      {formatDateTime(q.createdAt)}
                    </span>
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => {
                        setAnswerContent('');
                        setReplyModal({ open: true, question: q });
                      }}
                    >
                      <MessageSquareReply className="h-3.5 w-3.5" />
                      Trả lời
                    </Button>
                  </div>
                </div>

                <p className="mt-3 text-[14px] leading-6 text-[#0f172a]">{q.content}</p>

                {q.answers?.length > 0 && (
                  <div className="mt-3.5 space-y-2 border-t border-slate-900/8 pt-3">
                    {q.answers.map((ans) => (
                      <div key={ans.id} className="rounded-lg bg-[#f8fafc] p-3 text-[13px]">
                        <div className="flex justify-between text-[12px] text-[#64748b]">
                          <span className="font-medium text-[#0047b3]">{ans.responder?.fullName}</span>
                          <span className="tabular-nums">{formatDateTime(ans.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-[#334155]">{ans.content}</p>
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

      <Modal
        open={replyModal.open}
        onClose={() => setReplyModal({ open: false, question: null })}
        title={`Trả lời khách hàng ${replyModal.question?.customer?.fullName || ''}`}
      >
        {replyModal.question && (
          <form onSubmit={handleSendAnswer} className="space-y-4">
            <div className="rounded-xl bg-[#f8fafc] p-3.5 text-[13px] text-[#334155]">
              {replyModal.question.content}
            </div>
            <Textarea
              label="Nội dung trả lời"
              required
              rows={4}
              value={answerContent}
              onChange={(e) => setAnswerContent(e.target.value)}
              placeholder="Nhập tư vấn liều dùng, lưu ý tương tác thuốc..."
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setReplyModal({ open: false, question: null })}
              >
                Hủy
              </Button>
              <Button type="submit" loading={sending}>
                Gửi câu trả lời
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
