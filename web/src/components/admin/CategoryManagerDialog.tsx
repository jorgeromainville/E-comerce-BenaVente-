import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import {
  createCategory,
  deactivateCategory,
  errorMessage,
  updateCategory,
} from '../../lib/api';
import type { Category } from '../../lib/types';
import { validateCategoryForm, type CategoryFormValues } from '../../logic/admin.ts';
import { hasErrors, type FieldErrors } from '../../logic/validation.ts';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field, Input, Textarea } from '../ui/Field';
import { Icon } from '../ui/Icon';

interface CategoryManagerDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  onChanged: () => Promise<void> | void;
}

const EMPTY_FORM: CategoryFormValues = { name: '', description: '', isActive: true };

export function CategoryManagerDialog({
  open,
  onClose,
  categories,
  onChanged,
}: CategoryManagerDialogProps) {
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<CategoryFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEditingId(null);
    setValues(EMPTY_FORM);
    setErrors({});
    setFormError(null);
    setSaving(false);
    setBusyId(null);
  }, [open]);

  function update<K extends keyof CategoryFormValues>(key: K, value: CategoryFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setValues({
      name: category.name,
      description: category.description ?? '',
      isActive: category.isActive,
    });
    setErrors({});
    setFormError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setValues(EMPTY_FORM);
    setErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const result = validateCategoryForm(values);
    setErrors(result.errors);
    if (hasErrors(result.errors) || !result.payload) return;

    setSaving(true);
    try {
      if (editingId) {
        await updateCategory(editingId, result.payload);
        toast.success('Actualizamos la categoría.');
      } else {
        await createCategory(result.payload);
        toast.success(`Creamos la categoría "${result.payload.name}".`);
      }
      cancelEdit();
      await onChanged();
    } catch (err) {
      setFormError(
        errorMessage(err, 'No pudimos guardar la categoría. Revisa los datos e inténtalo otra vez.'),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(category: Category) {
    setBusyId(category.id);
    try {
      await deactivateCategory(category.id);
      toast.success(`Desactivamos la categoría "${category.name}".`);
      if (editingId === category.id) cancelEdit();
      await onChanged();
    } catch (err) {
      toast.error(
        errorMessage(
          err,
          'No pudimos desactivar la categoría. Si tiene productos activos, reasígnalos primero.',
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivate(category: Category) {
    setBusyId(category.id);
    try {
      await updateCategory(category.id, { isActive: true });
      toast.success(`Reactivamos la categoría "${category.name}".`);
      await onChanged();
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos reactivar la categoría. Inténtalo otra vez.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!saving && !busyId) onClose();
      }}
      title="Categorías"
      description="Organiza el catálogo. Una categoría con productos activos no se puede desactivar."
      size="lg"
    >
      <div className="flex flex-col gap-5">
        {categories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-tinta/15 px-4 py-5 text-center text-sm text-tinta/60">
            Aún no hay categorías. Crea la primera aquí abajo.
          </p>
        ) : (
          <ul className="divide-y divide-tinta/8 rounded-2xl border border-tinta/10 bg-[#fffdf8]">
            {categories.map((category) => {
              const busy = busyId === category.id;
              return (
                <li
                  key={category.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-tinta">
                      {category.name}
                      {category.isActive ? (
                        <Badge tone="success">Activa</Badge>
                      ) : (
                        <Badge tone="neutral">Inactiva</Badge>
                      )}
                      <span className="text-xs font-normal text-tinta/55">
                        {category._count?.products ?? 0}{' '}
                        {(category._count?.products ?? 0) === 1 ? 'producto' : 'productos'}
                      </span>
                    </p>
                    {category.description ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-tinta/60">
                        {category.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(category)}
                      disabled={busy || saving}
                    >
                      <Icon name="edit" size={14} />
                      Editar
                    </Button>
                    {category.isActive ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-700 hover:bg-red-50"
                        onClick={() => void handleDeactivate(category)}
                        loading={busy}
                        disabled={saving}
                      >
                        Desactivar
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleReactivate(category)}
                        loading={busy}
                        disabled={saving}
                      >
                        Reactivar
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-tinta/10 bg-hueso-dark/25 p-4"
          noValidate
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-tinta">
              {editingId ? 'Editar categoría' : 'Nueva categoría'}
            </h3>
            {editingId ? (
              <Button variant="ghost" size="sm" onClick={cancelEdit} disabled={saving}>
                Cancelar edición
              </Button>
            ) : null}
          </div>

          {formError ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {formError}
            </div>
          ) : null}

          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" htmlFor="category-name" error={errors.name}>
              <Input
                id="category-name"
                value={values.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Ej. Camisetas"
                invalid={Boolean(errors.name)}
                maxLength={80}
              />
            </Field>
            <Field
              label="Descripción"
              htmlFor="category-description"
              error={errors.description}
              optional
            >
              <Textarea
                id="category-description"
                value={values.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Breve descripción para la tienda."
                invalid={Boolean(errors.description)}
                rows={1}
                maxLength={500}
              />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-tinta">
              <input
                type="checkbox"
                checked={values.isActive}
                onChange={(event) => update('isActive', event.target.checked)}
                className="size-4 accent-cobalto"
              />
              Categoría activa
            </label>
            <Button type="submit" size="sm" loading={saving}>
              {editingId ? 'Guardar categoría' : 'Crear categoría'}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
