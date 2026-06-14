import { createAdminClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const resolvedParams = await params;
    const workspaceId = resolvedParams.workspaceId;

    const supabaseAdmin = await createAdminClient();

    // Get members from database
    const { data: members, error: membersError } = await (supabaseAdmin
      .from('workspace_members') as any)
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('joined_at', { ascending: true });

    if (membersError) {
      return NextResponse.json({ error: membersError.message }, { status: 400 });
    }

    // List all users to map emails
    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) {
      return NextResponse.json({ error: listError.message }, { status: 500 });
    }

    // Map emails to members list
    const enrichedMembers = (members as any[] || []).map((member) => {
      const userMatch = users.find((u) => u.id === member.user_id);
      return {
        ...member,
        email: userMatch?.email || 'Unknown',
      };
    });

    return NextResponse.json({ data: enrichedMembers });
  } catch (err: any) {
    console.error('[members api GET] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const resolvedParams = await params;
    const workspaceId = resolvedParams.workspaceId;
    const { email, role } = await request.json();

    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required' }, { status: 400 });
    }

    const supabaseAdmin = await createAdminClient();

    // Look up the user by email in auth.users
    const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) {
      return NextResponse.json({ error: listError.message }, { status: 500 });
    }

    const targetUser = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!targetUser) {
      return NextResponse.json(
        { error: `User with email "${email}" not found in auth database.` },
        { status: 404 }
      );
    }

    // Insert into workspace_members
    const { data, error } = await (supabaseAdmin
      .from('workspace_members') as any)
      .insert({
        workspace_id: workspaceId,
        user_id: targetUser.id,
        role,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'User is already a member of this workspace' }, { status: 400 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: { ...data, email: targetUser.email } });
  } catch (err: any) {
    console.error('[members api POST] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
