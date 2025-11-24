import { NextResponse } from 'next/server';
import { listAllFiles } from '@/lib/google-drive';

export async function GET() {
  try {
    const files = await listAllFiles();
    console.log(`Google Drive: ${files.length} arquivo(s) encontrado(s)`);
    return NextResponse.json({ files });
  } catch (error: any) {
    console.error('Erro ao listar arquivos do Google Drive:', error.message);
    return NextResponse.json(
      { 
        error: error.message || 'Erro ao listar arquivos do Google Drive'
      },
      { status: 500 }
    );
  }
}

