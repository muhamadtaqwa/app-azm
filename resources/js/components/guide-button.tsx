import { useState } from 'react';
import { BookOpen, CircleHelp, Download, Sprout, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function GuideButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={compact ? 'icon' : 'default'}
        onClick={() => setOpen(true)}
        aria-label="Panduan singkat"
        title="Panduan singkat"
        className={cn(!compact && 'w-full justify-start text-muted-foreground hover:text-foreground', compact && 'size-9 text-muted-foreground', className)}
      >
        <CircleHelp />
        {!compact && <span>Panduan</span>}
      </Button>

      {open && (
        <Modal open onOpenChange={(next) => !next && setOpen(false)} title="Panduan Singkat">
          <div className="space-y-3 text-sm leading-relaxed text-foreground">
            <div className="flex items-start gap-2.5 rounded-xl bg-[#f3f7f0] p-3">
              <Sprout className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold">Taman Ibadah</p>
                <p className="text-xs text-muted-foreground">
                  Buka <strong>Ceklis Harian</strong>, pilih tanggal, lalu pilih <em>Normal</em>, <em>Haid</em>, atau <em>Jeda</em>. Centang ibadah yang dilakukan, isi halaman Qur’an, lalu tekan <strong>Simpan Catatan</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-[#f6f1f3] p-3">
              <Wallet className="mt-0.5 size-4 shrink-0 text-[#92626d]" />
              <div>
                <p className="font-semibold">Keuangan</p>
                <p className="text-xs text-muted-foreground">
                  Catat pemasukan di <strong>Uang Saku</strong>, belanja harian di <strong>Pengeluaran Mingguan</strong>, dan uang yang disisihkan di <strong>Setor Emas / Pribadi / Cadangan</strong>. Setoran tabungan bukan pengeluaran.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-[#f5f3ec] p-3">
              <BookOpen className="mt-0.5 size-4 shrink-0 text-[#7d6c4d]" />
              <div>
                <p className="font-semibold">Refleksi & Target</p>
                <p className="text-xs text-muted-foreground">
                  Isi refleksi tiap akhir bulan untuk melihat perkembangan diri, dan ubah target harian atau anggaran kapan saja di <strong>Pengaturan</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-muted p-3">
              <Download className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold">Simpan Salinan</p>
                <p className="text-xs text-muted-foreground">
                  Tekan tombol <strong>CSV</strong> di halaman Taman Ibadah atau Keuangan untuk mengunduh backup catatanmu.
                </p>
              </div>
            </div>
          </div>

          <Button type="button" className="mt-4 w-full" onClick={() => setOpen(false)}>
            Mengerti
          </Button>
        </Modal>
      )}
    </>
  );
}
