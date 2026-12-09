"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MAX_NAME_LENGTH } from "@/lib/constraints";
import { IdentityCard } from "./identity-card";
import { Card, CardFooter, CardHeader, Saved } from "./settings-card";
import { useProfileForm } from "./use-profile-form";

export function ProfileSection({
  email,
  name: initialName,
}: {
  email: string;
  name: string | null;
}) {
  const form = useProfileForm(initialName);

  return (
    <div className="flex flex-col gap-4">
      {/* Previews the name as it is typed, before it is saved. */}
      <IdentityCard name={form.trimmed} email={email} />

      <Card>
        <form onSubmit={form.submit}>
          <CardHeader
            title="Nombre visible"
            description="Aparece en tu avatar y en la navegación. Si lo dejas vacío, se usa tu correo."
          />
          <div className="px-5 pt-4 pb-5">
            <Field
              label="Nombre"
              error={
                form.tooLong
                  ? `Máximo ${MAX_NAME_LENGTH} caracteres`
                  : form.error
              }
            >
              <Input
                value={form.name}
                autoComplete="name"
                placeholder="Cómo quieres que te llamemos"
                className="h-11 w-full"
                onChange={(e) => form.edit(e.target.value)}
              />
            </Field>
          </div>
          <CardFooter>
            <Saved message={form.saved} />
            {!form.unchanged && !form.pending ? (
              <Button variant="ghost" onClick={form.discard}>
                Descartar
              </Button>
            ) : null}
            <Button
              type="submit"
              variant="primary"
              disabled={form.pending || form.tooLong || form.unchanged}
            >
              {form.pending ? "Guardando…" : "Guardar"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
