import { NextResponse } from 'next/server';
import { listAllBlobs } from '@/lib/azure-blob';

export async function GET() {
  try {
    const files = await listAllBlobs();
    console.log(`Azure Blob: ${files.length} arquivo(s) encontrado(s)`);
    return NextResponse.json({ files });
  } catch (error: any) {
    console.error('Erro ao listar arquivos do Azure:', error.message);
    return NextResponse.json(
      { error: error.message || 'Erro ao listar arquivos do Azure Blob Storage' },
      { status: 500 }
    );
  }
}

