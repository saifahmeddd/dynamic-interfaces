import { createAdminClient } from '@/lib/supabase/server';
import { resolveCaller } from '@/lib/auth/caller';
import type { WorkspaceRole } from '@/lib/supabase/types';
import { NextResponse } from 'next/server';

const ASSIGNABLE_ROLES: WorkspaceRole[] = ['admin', 'member', 'viewer', 'guest'];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const resolvedParams = await params;
    const caller = await resolveCaller(resolvedParams.workspaceId);
    if (!caller.ok) {
      return NextResponse.json({ error: caller.error }, { status: caller.status });
    }
    const workspaceId = caller.workspaceId;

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
    const caller = await resolveCaller(resolvedParams.workspaceId);
    if (!caller.ok) {
      return NextResponse.json({ error: caller.error }, { status: caller.status });
    }
    if (caller.role !== 'owner' && caller.role !== 'admin') {
      return NextResponse.json({ error: 'Only workspace owners and admins can add members' }, { status: 403 });
    }
    const workspaceId = caller.workspaceId;
    const { email, role } = await request.json();

    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required' }, { status: 400 });
    }
    if (!ASSIGNABLE_ROLES.includes(role)) {
      return NextResponse.json({ error: `Role must be one of: ${ASSIGNABLE_ROLES.join(', ')}` }, { status: 400 });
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
