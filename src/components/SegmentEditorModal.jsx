import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Play,
  Crosshair,
  SlidersHorizontal,
  Code2,
  ListOrdered,
} from 'lucide-react';

/**
 * Herhangi bir YouTube URL'sinden veya doğrudan girilen 11 karakterlik metinden Video ID'yi ayıklar.
 */
export function extractYouTubeId(input = '') {
  const trimmed = String(input).trim();
  if (!trimmed) return '';

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const regex =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  return match ? match[1] : '';
}

function parseBulkSegments(rawText = '') {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error('JSON verisi bir dizi ([...]) olmalıdır.');
    }
    return parsed.map((item, idx) => {
      const start = Number(item.start);
      const end = Number(item.end);
      const text = String(item.text || '').trim();
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start || !text) {
        throw new Error(
          `${idx + 1}. segmentte geçersiz start, end veya boş text alanı var.`
        );
      }
      return {
        id: item.id || idx + 1,
        start,
        end,
        text,
      };
    });
  }

  const lines = trimmed
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const match = line.match(
      /^(\d+(?:\.\d+)?)\s*[-–,]\s*(\d+(?:\.\d+)?)\s*[|:]\s*(.+)$/
    );
    if (!match) {
      throw new Error(
        `${idx + 1}. satır formatı anlaşılamadı. Örnek: "18.5 - 22.2 | The city lights are fading slowly" veya JSON kullanın.`
      );
    }
    const start = Number(match[1]);
    const end = Number(match[2]);
    const text = match[3].trim();
    if (end <= start || !text) {
      throw new Error(
        `${idx + 1}. satırda bitiş saniyesi başlangıçtan büyük olmalı ve söz boş olmamalıdır.`
      );
    }
    return {
      id: idx + 1,
      start,
      end,
      text,
    };
  });
}

/**
 * Şarkı ve Segment Editörü Modalı (Timestamp & Söz Düzenleme + Yeni Şarkı Ekleme).
 * - Şarkı Başlığı, Sanatçı ve YouTube ID güncellenebilir.
 * - Her satırda start, end ve text düzenlenebilir.
 * - "Şu Anki Saniyeyi Al" ve "Bu Aralığı Dinle" kısayol butonları içerir.
 */
export function SegmentEditorModal({
  isOpen,
  onClose,
  initialSong,
  currentTime = 0,
  onSaveSong,
  onPreviewSegment,
}) {
  const isEditMode = Boolean(initialSong);

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [videoInput, setVideoInput] = useState('');
  const [mode, setMode] = useState('rows'); // 'rows' | 'json'
  const [rows, setRows] = useState([]);
  const [bulkJson, setBulkJson] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setMode('rows');

    if (initialSong) {
      setTitle(initialSong.title || '');
      setArtist(initialSong.artist || '');
      setVideoInput(initialSong.videoId || '');
      const mappedRows = (initialSong.segments || []).map((seg, i) => ({
        id: seg.id ?? i + 1,
        start: String(seg.start ?? 0),
        end: String(seg.end ?? 4),
        text: seg.text || '',
      }));
      setRows(
        mappedRows.length > 0
          ? mappedRows
          : [{ id: 1, start: '0', end: '4', text: '' }]
      );
      setBulkJson(JSON.stringify(initialSong.segments || [], null, 2));
    } else {
      setTitle('');
      setArtist('');
      setVideoInput('');
      const defaultRows = [
        { id: 1, start: '10.0', end: '14.0', text: '' },
        { id: 2, start: '14.5', end: '18.5', text: '' },
      ];
      setRows(defaultRows);
      setBulkJson(
        `[\n  { "start": 18.5, "end": 22.4, "text": "The city lights are fading slowly" },\n  { "start": 22.5, "end": 26.8, "text": "We walk together through the rain" }\n]`
      );
    }
  }, [isOpen, initialSong]);

  if (!isOpen) return null;

  const resolvedVideoId = extractYouTubeId(videoInput);

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  // Oynatıcının o anki saniyesini ilgili satırın start veya end alanına yazar
  const handleCaptureCurrentTime = (index, field) => {
    const captured = Number(currentTime || 0).toFixed(1);
    handleRowChange(index, field, captured);
  };

  // Satırdaki aralığı ana oynatıcıda test amaçlı çalar
  const handleTestRowSegment = (row) => {
    const startNum = Number(row.start);
    const endNum = Number(row.end);
    if (Number.isNaN(startNum) || Number.isNaN(endNum) || endNum <= startNum) {
      setError('Dinlemek için geçerli bir Başlangıç ve Bitiş saniyesi girin.');
      return;
    }
    setError('');
    onPreviewSegment?.({
      id: row.id || 999,
      start: startNum,
      end: endNum,
      text: row.text || 'Test',
    });
  };

  const handleAddRow = () => {
    const last = rows[rows.length - 1];
    const nextStart = last?.end
      ? (Number(last.end) + 0.2).toFixed(1)
      : '0.0';
    const nextEnd = (Number(nextStart) + 4.0).toFixed(1);
    setRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        start: nextStart,
        end: nextEnd,
        text: '',
      },
    ]);
  };

  const handleRemoveRow = (index) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSwitchMode = (targetMode) => {
    if (targetMode === 'json' && mode === 'rows') {
      const clean = rows.map((r, idx) => ({
        id: idx + 1,
        start: Number(r.start) || 0,
        end: Number(r.end) || 0,
        text: r.text.trim(),
      }));
      setBulkJson(JSON.stringify(clean, null, 2));
    } else if (targetMode === 'rows' && mode === 'json') {
      try {
        const parsed = parseBulkSegments(bulkJson);
        if (parsed.length > 0) {
          setRows(
            parsed.map((p, idx) => ({
              id: idx + 1,
              start: String(p.start),
              end: String(p.end),
              text: p.text,
            }))
          );
        }
      } catch {
        // JSON henüz tamamlanmadıysa mevcut satırları koru
      }
    }
    setMode(targetMode);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!resolvedVideoId) {
      setError('Geçerli bir YouTube URL veya 11 karakterlik Video ID girin.');
      return;
    }

    if (!title.trim()) {
      setError('Lütfen şarkı başlığını girin.');
      return;
    }

    let finalSegments = [];
    try {
      if (mode === 'rows') {
        const nonEmptyRows = rows.filter((r) => r.text.trim() !== '');
        if (nonEmptyRows.length === 0) {
          setError('En az 1 adet dolu şarkı sözü satırı girmelisiniz.');
          return;
        }
        finalSegments = nonEmptyRows.map((r, idx) => {
          const start = Number(r.start);
          const end = Number(r.end);
          if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
            throw new Error(
              `${idx + 1}. satırda bitiş saniyesi (${r.end}) başlangıç saniyesinden (${r.start}) büyük olmalıdır.`
            );
          }
          return {
            id: idx + 1,
            start: Number(start.toFixed(2)),
            end: Number(end.toFixed(2)),
            text: r.text.trim(),
          };
        });
      } else {
        finalSegments = parseBulkSegments(bulkJson);
        if (finalSegments.length === 0) {
          setError('En az 1 adet segment girmelisiniz.');
          return;
        }
      }
    } catch (err) {
      setError(err.message || 'Segment verileri geçersiz.');
      return;
    }

    const savedSong = {
      ...(initialSong || {}),
      id: initialSong?.id || `song-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim() || 'Bilinmeyen Sanatçı',
      videoId: resolvedVideoId,
      difficulty: initialSong?.difficulty || 'Özel',
      segments: finalSegments,
    };

    onSaveSong(savedSong, !isEditMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-ink/45">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-paper border-2 border-ink shadow-2xl overflow-hidden">
        {/* Modal Üst Başlık */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule bg-paper-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-none bg-paper-2 border border-ink flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4 text-ink" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-ink tracking-tight">
                {isEditMode
                  ? `Segment & Şarkı Editörü — ${initialSong.title}`
                  : 'Yeni Şarkı & Segment Ekle'}
              </h2>
              <p className="text-[11px] text-ink-soft">
                Anlık video saniyesi:{' '}
                <span className="font-mono text-ink font-semibold">
                  {Number(currentTime || 0).toFixed(1)}s
                </span>{' '}
                • Değişiklikler kalıcı olarak kaydedilir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-ink-soft hover:text-ink hover:bg-paper-2 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kaydırılabilir Form Gövdesi */}
        <form
          id="segment-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6 space-y-5"
        >
          {/* Şarkı Üst Bilgileri & Küçük Kapak Önizlemesi */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center bg-paper-2 p-4 rounded-none border border-rule">
            <div className="sm:col-span-2 flex justify-center">
              <div className="w-24 h-16 rounded-none overflow-hidden bg-card border border-rule flex items-center justify-center shrink-0">
                {resolvedVideoId ? (
                  <img
                    src={`https://img.youtube.com/vi/${resolvedVideoId}/mqdefault.jpg`}
                    alt="Kapak"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] text-ink-faint text-center px-1">
                    YouTube Önizleme
                  </span>
                )}
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                Şarkı Başlığı *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Never Gonna Give You Up"
                className="w-full px-3 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs text-ink focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                Sanatçı
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Örn: Rick Astley"
                className="w-full px-3 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs text-ink focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                YouTube URL / ID *
              </label>
              <input
                type="text"
                value={videoInput}
                onChange={(e) => setVideoInput(e.target.value)}
                placeholder="dQw4w9WgXcQ"
                className="w-full px-3 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs font-mono text-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Segment Başlığı ve Görünüm Seçici */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Zaman Damgaları & Şarkı Sözleri ({rows.length} Satır)
              </h3>
              <p className="text-[11px] text-ink-soft">
                Hedef ikonuna tıklayarak videonun o anki saniyesini (`{Number(currentTime || 0).toFixed(1)}s`) yakalayabilir veya play ikonuyla aralığı dinleyebilirsiniz.
              </p>
            </div>

            <div className="inline-flex rounded-none bg-paper-2 p-1 border border-rule">
              <button
                type="button"
                onClick={() => handleSwitchMode('rows')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-none text-xs font-medium transition-colors cursor-pointer ${ mode === 'rows' ? 'bg-paper-2 text-ink border border-ink' : 'text-ink-soft hover:text-ink' }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                Satır Editörü
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('json')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-none text-xs font-medium transition-colors cursor-pointer ${ mode === 'json' ? 'bg-paper-2 text-ink border border-ink' : 'text-ink-soft hover:text-ink' }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                JSON / Toplu Metin
              </button>
            </div>
          </div>

          {/* Satır Bazlı Segment Editörü */}
          {mode === 'rows' ? (
            <div className="space-y-2.5">
              {rows.map((row, idx) => (
                <div
                  key={row.id ?? idx}
                  className="grid grid-cols-12 gap-2 items-end bg-paper-2 hover:bg-paper-2 p-3 rounded-none border border-rule transition-colors"
                >
                  {/* Başlangıç Saniyesi + Şu Anki Saniyeyi Al */}
                  <div className="col-span-6 sm:col-span-2">
                    <label className="flex items-center justify-between text-[10px] font-medium text-ink-soft mb-1">
                      <span>Başlangıç (sn)</span>
                      <button
                        type="button"
                        onClick={() => handleCaptureCurrentTime(idx, 'start')}
                        title={`Oynatıcının şu anki saniyesini (${Number(currentTime || 0).toFixed(1)}s) başlangıca yaz`}
                        className="text-ink hover:text-ink inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Al</span>
                      </button>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={row.start}
                      onChange={(e) =>
                        handleRowChange(idx, 'start', e.target.value)
                      }
                      className="w-full px-2.5 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs font-mono text-ink focus:outline-none"
                    />
                  </div>

                  {/* Bitiş Saniyesi + Şu Anki Saniyeyi Al */}
                  <div className="col-span-6 sm:col-span-2">
                    <label className="flex items-center justify-between text-[10px] font-medium text-ink-soft mb-1">
                      <span>Bitiş (sn)</span>
                      <button
                        type="button"
                        onClick={() => handleCaptureCurrentTime(idx, 'end')}
                        title={`Oynatıcının şu anki saniyesini (${Number(currentTime || 0).toFixed(1)}s) bitişe yaz`}
                        className="text-ink hover:text-ink inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Al</span>
                      </button>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={row.end}
                      onChange={(e) =>
                        handleRowChange(idx, 'end', e.target.value)
                      }
                      className="w-full px-2.5 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs font-mono text-ink focus:outline-none"
                    />
                  </div>

                  {/* Söz Metni */}
                  <div className="col-span-10 sm:col-span-6">
                    <label className="block text-[10px] font-medium text-ink-soft mb-1">
                      #{idx + 1} Şarkı Sözü Metni (`text`)
                    </label>
                    <input
                      type="text"
                      value={row.text}
                      onChange={(e) =>
                        handleRowChange(idx, 'text', e.target.value)
                      }
                      placeholder="İngilizce cümleyi yazın..."
                      className="w-full px-3 py-2 rounded-none bg-card border border-rule focus:border-ink text-xs text-ink focus:outline-none"
                    />
                  </div>

                  {/* Bu Aralığı Dinle & Satırı Sil Butonları */}
                  <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => handleTestRowSegment(row)}
                      title="Bu Aralığı Dinle (Önizleme)"
                      className="p-2 rounded-none bg-paper-2 hover:bg-paper-2 text-ink border border-ink transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>

                    <button
                      type="button"
                      disabled={rows.length <= 1}
                      onClick={() => handleRemoveRow(idx)}
                      title="Satırı Sil"
                      className="p-2 rounded-none text-ink-soft hover:text-pencil hover:bg-pencil-soft disabled:opacity-30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-none text-xs font-semibold bg-paper-2 hover:bg-paper-2 text-ink border border-ink transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Yeni Satır Ekle</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-ink-soft">
                JSON dizisi <code>{`[{ "start": 18.4, "end": 22.4, "text": "..." }]`}</code> veya
                satır bazlı <code>18.4 - 22.4 | Cümle</code> formatında düzenleyebilirsiniz:
              </p>
              <textarea
                rows={9}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                className="w-full p-4 rounded-none bg-card border border-rule focus:border-ink font-mono text-xs text-ink focus:outline-none custom-scrollbar"
              />
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-none bg-pencil-soft border border-pencil flex items-center gap-2 text-xs text-pencil">
              <AlertCircle className="w-4 h-4 text-pencil shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Modal Alt Bar: Kaydet & Kapat */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-rule bg-paper-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-semibold text-ink-soft hover:text-ink transition-colors cursor-pointer"
          >
            Vazgeç
          </button>

          <button
            type="submit"
            form="segment-editor-form"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold bg-ink text-paper transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Kaydet</span>
          </button>
        </div>
      </div>
    </div>
  );
}

