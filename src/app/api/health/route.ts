import { NextResponse } from "next/server";
export async function GET(){return NextResponse.json({ok:true,service:"job-station",brand:"OpenLab",stage:"preview",databaseConfigured:Boolean(process.env.DATABASE_URL),aiConfigured:Boolean(process.env.OPENAI_API_KEY)});}
