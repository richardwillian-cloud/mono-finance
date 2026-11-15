import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { Input, Select } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { categorySchema, type CategoryValues } from '@/schemas'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { toast } from '@/stores/ui.store'
import type { Category, TransactionType } from '@/types'

const FORM_ID = 'category-form'

function CategoryForm({
  type,
  editing,
  onSaved,
  onSavingChange,
}: {
  type: TransactionType
  editing: Category | null
  onSaved: () => void
  onSavingChange: (v: boolean) => void
}) {
  const addCategory = useDataStore((s) => s.addCategory)
  const editCategory = useDataStore((s) => s.editCategory)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: editing?.name ?? '' },
  })

  async function onSubmit(values: CategoryValues) {
    onSavingChange(true)
    try {
      if (editing) await editCategory(editing.id, { name: values.name })
      else await addCategory({ name: values.name, type, color: '#8995A8' })
      toast.success(editing ? 'Categoria atualizada' : 'Categoria criada')
      onSaved()
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Input
        label="Nome da categoria"
        placeholder={type === 'income' ? 'Ex.: Freelas' : 'Ex.: Pets'}
        autoFocus
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
    </form>
  )
}

export function CategoryManager({ type }: { type: TransactionType }) {
  const categories = useDataStore((s) => s.categories)
  const transactions = useDataStore((s) => s.transactions)
  const recurring = useDataStore((s) => s.recurring)
  const removeCategory = useDataStore((s) => s.removeCategory)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [reassignTo, setReassignTo] = useState('')
  const [busy, setBusy] = useState(false)

  const list = useMemo(() => categories.filter((c) => c.type === type), [categories, type])
  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of transactions) map.set(t.category_id, (map.get(t.category_id) ?? 0) + 1)
    for (const r of recurring) map.set(r.category_id, (map.get(r.category_id) ?? 0) + 1)
    return map
  }, [transactions, recurring])

  const inUse = deleting ? (usage.get(deleting.id) ?? 0) : 0
  const alternatives = deleting ? list.filter((c) => c.id !== deleting.id) : []

  function startDelete(c: Category) {
    setDeleting(c)
    setReassignTo('')
  }

  async function confirmDelete() {
    if (!deleting) return
    if (inUse > 0 && !reassignTo) {
      toast.error('Escolha para onde mover', 'Selecione a categoria que vai receber as movimentações.')
      return
    }
    setBusy(true)
    try {
      await removeCategory(deleting.id, inUse > 0 ? reassignTo : undefined)
      toast.success('Categoria excluída')
      setDeleting(null)
    } catch (err) {
      toast.error('Não foi possível excluir', errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const noun = type === 'income' ? 'receita' : 'despesa'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Organize suas {type === 'income' ? 'receitas' : 'despesas'} do seu jeito. Crie, renomeie e exclua categorias.
        </p>
        <Button
          icon={<Plus className="size-4" />}
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          Nova categoria
        </Button>
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState
            icon={<Tag className="size-6" />}
            title={`Nenhuma categoria de ${noun}`}
            description="Crie sua primeira categoria para poder cadastrar movimentações."
          />
        ) : (
          <ul>
            {list.map((c) => (
              <li key={c.id} className="flex items-center gap-3 border-t border-line px-5 py-3 first:border-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="text-xs text-muted">
                    {(usage.get(c.id) ?? 0) === 0
                      ? 'Sem uso ainda'
                      : `${usage.get(c.id)} ${(usage.get(c.id) ?? 0) === 1 ? 'lançamento' : 'lançamentos'}`}
                  </p>
                </div>
                <IconButton
                  label={`Editar ${c.name}`}
                  onClick={() => {
                    setEditing(c)
                    setFormOpen(true)
                  }}
                >
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton label={`Excluir ${c.name}`} onClick={() => startDelete(c)} className="hover:text-expense">
                  <Trash2 className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar categoria' : `Nova categoria de ${noun}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} loading={saving}>
              Salvar
            </Button>
          </>
        }
      >
        <CategoryForm
          key={editing?.id ?? 'new'}
          type={type}
          editing={editing}
          onSavingChange={setSaving}
          onSaved={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Excluir categoria?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={busy}
              disabled={inUse > 0 && alternatives.length === 0}
              onClick={() => void confirmDelete()}
            >
              Excluir
            </Button>
          </>
        }
      >
        {deleting && (
          <div className="space-y-4 text-sm leading-relaxed text-muted">
            <p>
              A categoria <strong className="text-fg">{deleting.name}</strong> será apagada
              {type === 'expense' ? ', junto com o orçamento dela (se houver)' : ''}.
            </p>
            {inUse > 0 &&
              (alternatives.length === 0 ? (
                <p className="rounded-lg border border-warn/40 p-3 text-warn">
                  Ela tem {inUse} lançamento(s) e é a única categoria de {noun}. Crie outra categoria antes para poder
                  mover esses lançamentos.
                </p>
              ) : (
                <>
                  <p>
                    Ela tem <strong className="text-fg">{inUse}</strong> lançamento(s). Para onde quer movê-los?
                  </p>
                  <Select
                    aria-label="Mover lançamentos para"
                    value={reassignTo}
                    onChange={(e) => setReassignTo(e.target.value)}
                  >
                    <option value="">Escolha uma categoria…</option>
                    {alternatives.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </>
              ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
