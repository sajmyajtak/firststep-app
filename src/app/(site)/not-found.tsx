import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-gradient text-8xl font-semibold tracking-tighter">404</p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Tahle stránka neexistuje</h1>
      <p className="mt-2 text-muted-fg">Možná se přejmenovala, nebo jsi jen překlepl(a) adresu.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/">Na úvod</ButtonLink>
        <ButtonLink href="/explore" variant="outline">
          <Compass /> Objevovat tvůrce
        </ButtonLink>
      </div>
    </div>
  );
}
