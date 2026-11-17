import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { checkinTimeoutSegundos } from '@/lib/settings';

async function ejecutar() {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.rpc('marcar_expiradas', {
    timeout_segundos: await checkinTimeoutSegundos(),
  });
  if (error) throw error;
  return data as number;
}

export async function POST(req: Request) {
  const espera = req.headers.get('authorization') ?? '';
  if (!process.env.CRON_SECRET || espera !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const expiradas = await ejecutar();
    return NextResponse.json({ ok: true, expiradas });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error' },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const expiradas = await ejecutar();
    return NextResponse.json({ ok: true, expiradas });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error' },
      { status: 500 },
    );
  }
}
