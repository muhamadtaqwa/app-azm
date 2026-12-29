import { useForm } from '@inertiajs/react';
import { Save } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import type { Reflection } from '@/lib/types';

export function ReflectionEditor({
  kind,
  year,
  period,
  questions,
  existing,
  title,
}: {
  kind: Reflection['kind'];
  year: number;
  period: number;
  questions: string[];
  existing?: Reflection;
  title: string;
}) {
  const form = useForm({
    kind,
    year,
    period,
    answers: questions.map((_, i) => existing?.answers[i] ?? ''),
  });

  return (
    <Card className="p-3 sm:p-4">
      <h2 className="type-section">{title}</h2>
      <form
        className="mt-3 space-y-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          form.post('/refleksi', { preserveScroll: true });
        }}
      >
        {questions.map((q, i) => (
          <Field
            key={q}
            label={q}
            htmlFor={`reflection-${i}`}
            error={form.errors[`answers.${i}` as keyof typeof form.errors]}
          >
            <Textarea
              id={`reflection-${i}`}
              maxLength={5000}
              className={kind !== 'finance' ? 'field-sizing-content supports-[field-sizing:content]:resize-none' : undefined}
              value={form.data.answers[i]}
              placeholder="Tuliskan dengan jujur dan lembut…"
              onChange={(e) =>
                form.setData(
                  'answers',
                  form.data.answers.map((a, j) => (i === j ? e.target.value : a)),
                )
              }
            />
          </Field>
        ))}
        <Button disabled={form.processing}>
          <Save />
          {form.processing ? 'Menyimpan…' : 'Simpan Refleksi'}
        </Button>
      </form>
    </Card>
  );
}
