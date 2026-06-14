'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type {
  Task,
  TaskStatus,
  TaskPriority,
  WorkspaceMember,
  Epic,
  Sprint,
  Label,
  TaskCommentWithAuthor,
  CustomFieldWithValue,
  UpdateTaskInput,
} from '@/types/pm';
import {
  getTask,
  updateTask,
  deleteTask,
  getSubtasks,
  createTask,
  getTaskRelations,
  addTaskRelation,
  removeTaskRelation,
  addTaskLabel,
  removeTaskLabel,
  getTaskActivities,
  logActivity,
} from '@/lib/pm/tasks';
import { getProjectMembers } from '@/lib/pm/projects';
import { getEpics } from '@/lib/pm/epics';
import { getSprints } from '@/lib/pm/sprints';
import { getLabels, createLabel } from '@/lib/pm/labels';
import { getComments, createComment, deleteComment } from '@/lib/pm/comments';
import { getCustomFields, getCustomFieldValues, setCustomFieldValue } from '@/lib/pm/custom-fields';
import { PriorityIcon } from '@/components/pm/PriorityIcon';
import { StatusBadge } from '@/components/pm/StatusBadge';
import { UserAvatar } from '@/components/pm/UserAvatar';
import { LabelPill } from '@/components/pm/LabelPill';
import { InlineEdit } from '@/components/pm/InlineEdit';
import { MarkdownEditor } from '@/components/pm/MarkdownEditor';

interface TaskDrawerProps {
  taskId: string;
  onClose: () => void;
  workspaceId: string;
  projectId: string;
}

interface LocalAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string;
  uploaded_at: string;
}

export function TaskDrawer({ taskId, onClose, workspaceId, projectId }: TaskDrawerProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'meta' | 'files'>('details');
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Metadata catalogs
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [epics, setEpics] = useState<Epic[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [allLabels, setAllLabels] = useState<Label[]>([]);
  const [otherTasks, setOtherTasks] = useState<Task[]>([]);

  // Subtasks
  const [subtasks, setSubtasks] = useState<Task[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Task Relations
  const [relations, setRelations] = useState<{ asSource: any[]; asTarget: any[] }>({ asSource: [], asTarget: [] });
  const [selectedRelationTarget, setSelectedRelationTarget] = useState('');
  const [relationType, setRelationType] = useState<'blocks' | 'is_blocked_by' | 'duplicates' | 'relates_to'>('relates_to');

  // Comments
  const [comments, setComments] = useState<TaskCommentWithAuthor[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  // Local Storage Attachments
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Custom Fields
  const [customFields, setCustomFields] = useState<CustomFieldWithValue[]>([]);

  // Activities
  const [activities, setActivities] = useState<any[]>([]);

  const supabase = createClient();

  // Load active user session
  useEffect(() => {
    async function getSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setUserId(user.id);
    }
    getSession();
  }, [supabase]);

  const loadAllTaskData = async () => {
    setLoading(true);
    try {
      const [
        taskRes,
        membersRes,
        epicsRes,
        sprintsRes,
        labelsRes,
        subtasksRes,
        relationsRes,
        commentsRes,
        customFieldsRes,
        customFieldValuesRes,
        activitiesRes,
      ] = await Promise.all([
        getTask(supabase, taskId),
        getProjectMembers(supabase, projectId),
        getEpics(supabase, projectId),
        getSprints(supabase, workspaceId, projectId),
        getLabels(supabase, workspaceId, projectId),
        getSubtasks(supabase, taskId),
        getTaskRelations(supabase, taskId),
        getComments(supabase, taskId),
        getCustomFields(supabase, workspaceId, projectId),
        getCustomFieldValues(supabase, taskId),
        getTaskActivities(supabase, taskId),
      ]);

      if (taskRes.data) {
        setTask(taskRes.data);
      }
      setEpics(epicsRes.data ?? []);
      setSprints(sprintsRes.data ?? []);
      setAllLabels(labelsRes.data ?? []);
      setSubtasks(subtasksRes.data ?? []);
      setRelations(relationsRes);
      setActivities(activitiesRes.data ?? []);

      // Organize threaded comments
      const rawComments = commentsRes.data ?? [];
      const userRes = await fetch(`/api/workspaces/${workspaceId}/members`);
      const userBody = await userRes.json();
      const wsMems = userBody.data ?? [];

      const enrichedMembers = (membersRes.data ?? []).map((pm: any) => {
        const match = wsMems.find((wm: any) => wm.user_id === pm.user_id);
        return {
          ...pm,
          display_name: match ? (match.display_name || match.email.split('@')[0]) : pm.user_id.slice(0, 8),
          email: match?.email || '',
        };
      });
      setMembers(enrichedMembers);

      const commentsWithAuthors = rawComments.map((c: any) => {
        const authorMatch = wsMems.find((m: any) => m.user_id === c.author_id);
        return {
          ...c,
          author: authorMatch
            ? { id: c.author_id, email: authorMatch.email, display_name: authorMatch.display_name || undefined }
            : null,
        };
      });

      // Thread comments
      const rootComments = commentsWithAuthors.filter((c: any) => !c.parent_comment_id);
      const childComments = commentsWithAuthors.filter((c: any) => c.parent_comment_id);

      rootComments.forEach((root: any) => {
        root.replies = childComments.filter((c: any) => c.parent_comment_id === root.id);
      });
      setComments(rootComments);

      // Load custom fields values
      const fields = customFieldsRes.data ?? [];
      const values = customFieldValuesRes.data ?? [];
      const enrichedFields = fields.map((f: any) => {
        const valMatch = values.find((v: any) => v.custom_field_id === f.id);
        return {
          ...f,
          value: valMatch || undefined,
        };
      });
      setCustomFields(enrichedFields);

      // Load local attachments
      const savedFiles = localStorage.getItem(`task-attachments-${taskId}`);
      if (savedFiles) {
        setAttachments(JSON.parse(savedFiles));
      } else {
        setAttachments([]);
      }

      // Fetch other project tasks (excluding this one) for relation linking
      const otherTasksRes = await supabase
        .from('tasks')
        .select('id, title, status, priority, sequence_number')
        .eq('project_id', projectId)
        .neq('id', taskId);
      setOtherTasks(otherTasksRes.data ?? []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAllTaskData();
  }, [taskId]);

  const handleUpdateField = async (fields: UpdateTaskInput, actionLabel: string, oldVal?: any, newVal?: any) => {
    if (!task) return;
    const { data, error } = await updateTask(supabase, taskId, fields);
    if (error) {
      console.error(error.message);
    } else if (data) {
      setTask((prev) => (prev ? { ...prev, ...data } : null));
      await logActivity(supabase, taskId, userId, actionLabel, oldVal, newVal);
      const actRes = await getTaskActivities(supabase, taskId);
      setActivities(actRes.data ?? []);
    }
  };

  // Subtask CRUD
  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim() || !userId) return;

    const { data, error } = await createTask(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      title: newSubtaskTitle.trim(),
      status: 'todo',
      priority: 'none',
      reporter_id: userId,
      parent_task_id: taskId,
    });

    if (error) {
      console.error(error.message);
    } else if (data) {
      setNewSubtaskTitle('');
      const subtasksRes = await getSubtasks(supabase, taskId);
      setSubtasks(subtasksRes.data ?? []);
      await logActivity(supabase, taskId, userId, 'added_subtask', null, newSubtaskTitle.trim());
      const actRes = await getTaskActivities(supabase, taskId);
      setActivities(actRes.data ?? []);
    }
  };

  const handleToggleSubtask = async (sub: Task) => {
    const nextStatus: TaskStatus = sub.status === 'done' ? 'todo' : 'done';
    const updates: Partial<Task> = { status: nextStatus };
    if (nextStatus === 'done') {
      updates.completed_at = new Date().toISOString();
    } else {
      updates.completed_at = null;
    }
    const { error } = await updateTask(supabase, sub.id, updates as any);
    if (error) {
      console.error(error.message);
    } else {
      const subtasksRes = await getSubtasks(supabase, taskId);
      setSubtasks(subtasksRes.data ?? []);
    }
  };

  // Relations CRUD
  const handleAddRelation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRelationTarget) return;

    const { error } = await addTaskRelation(
      supabase,
      taskId,
      selectedRelationTarget,
      relationType,
      userId || undefined
    );

    if (error) {
      console.error(error.message);
    } else {
      setSelectedRelationTarget('');
      const rels = await getTaskRelations(supabase, taskId);
      setRelations(rels);
    }
  };

  const handleRemoveRelation = async (targetId: string, type: any) => {
    const { error } = await removeTaskRelation(supabase, taskId, targetId, type);
    if (error) {
      console.error(error.message);
    } else {
      const rels = await getTaskRelations(supabase, taskId);
      setRelations(rels);
    }
  };

  // Comment CRUD
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !userId) return;

    const { error } = await createComment(supabase, {
      task_id: taskId,
      author_id: userId,
      content: newComment.trim(),
    });

    if (error) {
      console.error(error.message);
    } else {
      setNewComment('');
      const commentsRes = await getComments(supabase, taskId);
      const rawComments = commentsRes.data ?? [];
      const userRes = await fetch(`/api/workspaces/${workspaceId}/members`);
      const userBody = await userRes.json();
      const wsMems = userBody.data ?? [];

      const commentsWithAuthors = rawComments.map((c: any) => {
        const authorMatch = wsMems.find((m: any) => m.user_id === c.author_id);
        return {
          ...c,
          author: authorMatch
            ? { id: c.author_id, email: authorMatch.email, display_name: authorMatch.display_name || undefined }
            : null,
        };
      });

      const rootComments = commentsWithAuthors.filter((c: any) => !c.parent_comment_id);
      const childComments = commentsWithAuthors.filter((c: any) => c.parent_comment_id);

      rootComments.forEach((root: any) => {
        root.replies = childComments.filter((c: any) => c.parent_comment_id === root.id);
      });
      setComments(rootComments);
    }
  };

  const handleAddReply = async (parentCommentId: string) => {
    if (!replyContent.trim() || !userId) return;

    const { error } = await createComment(supabase, {
      task_id: taskId,
      author_id: userId,
      content: replyContent.trim(),
      parent_comment_id: parentCommentId,
    });

    if (error) {
      console.error(error.message);
    } else {
      setReplyContent('');
      setReplyingToId(null);
      // Reload comments
      const commentsRes = await getComments(supabase, taskId);
      const rawComments = commentsRes.data ?? [];
      const userRes = await fetch(`/api/workspaces/${workspaceId}/members`);
      const userBody = await userRes.json();
      const wsMems = userBody.data ?? [];

      const commentsWithAuthors = rawComments.map((c: any) => {
        const authorMatch = wsMems.find((m: any) => m.user_id === c.author_id);
        return {
          ...c,
          author: authorMatch
            ? { id: c.author_id, email: authorMatch.email, display_name: authorMatch.display_name || undefined }
            : null,
        };
      });

      const rootComments = commentsWithAuthors.filter((c: any) => !c.parent_comment_id);
      const childComments = commentsWithAuthors.filter((c: any) => c.parent_comment_id);

      rootComments.forEach((root: any) => {
        root.replies = childComments.filter((c: any) => c.parent_comment_id === root.id);
      });
      setComments(rootComments);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const { error } = await deleteComment(supabase, commentId);
    if (error) {
      console.error(error.message);
    } else {
      // Reload comments
      const commentsRes = await getComments(supabase, taskId);
      const rawComments = commentsRes.data ?? [];
      const userRes = await fetch(`/api/workspaces/${workspaceId}/members`);
      const userBody = await userRes.json();
      const wsMems = userBody.data ?? [];

      const commentsWithAuthors = rawComments.map((c: any) => {
        const authorMatch = wsMems.find((m: any) => m.user_id === c.author_id);
        return {
          ...c,
          author: authorMatch
            ? { id: c.author_id, email: authorMatch.email, display_name: authorMatch.display_name || undefined }
            : null,
        };
      });

      const rootComments = commentsWithAuthors.filter((c: any) => !c.parent_comment_id);
      const childComments = commentsWithAuthors.filter((c: any) => c.parent_comment_id);

      rootComments.forEach((root: any) => {
        root.replies = childComments.filter((c: any) => c.parent_comment_id === root.id);
      });
      setComments(rootComments);
    }
  };

  // Local Storage Attachments
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    // Limit to 1.5MB to preserve local storage bounds
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('File size is too large (maximum limit is 1.5MB for local storage uploads).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const newFile: LocalAttachment = {
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl,
        uploaded_at: new Date().toISOString(),
      };

      const nextAttachments = [...attachments, newFile];
      localStorage.setItem(`task-attachments-${taskId}`, JSON.stringify(nextAttachments));
      setAttachments(nextAttachments);
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteAttachment = (fileId: string) => {
    const nextAttachments = attachments.filter((a) => a.id !== fileId);
    localStorage.setItem(`task-attachments-${taskId}`, JSON.stringify(nextAttachments));
    setAttachments(nextAttachments);
  };

  // Custom Field value CRUD
  const handleCustomFieldChange = async (fieldId: string, value: any) => {
    const { error } = await setCustomFieldValue(supabase, taskId, fieldId, value);
    if (error) {
      console.error(error.message);
    } else {
      setCustomFields((prev) =>
        prev.map((f) => (f.id === fieldId ? { ...f, value: { ...f.value, value } as any } : f))
      );
    }
  };

  const handleLabelToggle = async (labelId: string, isAssigned: boolean) => {
    if (isAssigned) {
      await removeTaskLabel(supabase, taskId, labelId);
    } else {
      await addTaskLabel(supabase, taskId, labelId);
    }
    // Reload task details to get fresh labels
    const taskRes = await getTask(supabase, taskId);
    if (taskRes.data) setTask(taskRes.data);
  };

  const handleDeleteTask = async () => {
    const { error } = await deleteTask(supabase, taskId);
    if (error) {
      console.error(error.message);
    } else {
      onClose();
    }
  };

  if (loading || !task) {
    return (
      <div className="fixed inset-y-0 right-0 w-[540px] bg-surface border-l border-border z-[100] flex items-center justify-center">
        <span className="text-xs text-textmuted animate-pulse">Loading task details...</span>
      </div>
    );
  }

  // Check if labels are assigned
  const taskLabels = (task as any).labels?.map((l: any) => l.label) ?? [];

  return (
    <div
      className="fixed inset-y-0 right-0 w-[540px] bg-surface border-l border-border z-[100] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-200"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex items-center justify-between shrink-0 bg-background/50">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-textmuted uppercase tracking-wider">
            {task.sequence_number ? `ENG-${task.sequence_number}` : 'Task Details'}
          </span>
          <div className="flex bg-border/40 p-0.5 rounded-lg shrink-0">
            {(['details', 'meta', 'files'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold ${
                  activeTab === t
                    ? 'bg-surface text-textprimary shadow-sm'
                    : 'text-textmuted hover:text-textprimary'
                }`}
              >
                {t === 'details' ? 'Details' : t === 'meta' ? 'Attributes' : 'Files & Logs'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDeleteTask}
            className="text-[10px] text-danger hover:underline px-2"
          >
            Delete
          </button>
          <button onClick={onClose} className="text-textmuted hover:text-textprimary text-sm p-1.5 transition-colors">
            ✕
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'details' && (
          <div className="p-5 space-y-6">
            {/* Title */}
            <div>
              <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Title
              </label>
              <InlineEdit
                value={task.title}
                onSave={(val) => handleUpdateField({ title: val }, 'updated_title', task.title, val)}
                className="text-base font-bold text-textprimary border-none p-0 focus:border-b focus:border-border rounded-none"
              />
            </div>

            {/* Description Markdown Editor */}
            <div>
              <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1.5">
                Description
              </label>
              <MarkdownEditor
                value={task.description ?? ''}
                onChange={(val) => handleUpdateField({ description: val }, 'updated_description')}
              />
            </div>

            {/* Subtasks */}
            <div className="border-t border-border pt-4">
              <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-2">
                Subtasks Checklist
              </h4>
              <div className="space-y-1.5">
                {subtasks.map((sub) => (
                  <div key={sub.id} className="flex items-center gap-2 group">
                    <input
                      type="checkbox"
                      checked={sub.status === 'done'}
                      onChange={() => handleToggleSubtask(sub)}
                      className="rounded border-border bg-background focus:ring-0 text-pm h-3.5 w-3.5"
                    />
                    <span
                      className={`text-xs flex-1 ${
                        sub.status === 'done' ? 'text-textmuted line-through' : 'text-textprimary'
                      }`}
                    >
                      {sub.title}
                    </span>
                  </div>
                ))}
                <form onSubmit={handleAddSubtask} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="+ Add subtask checklist item..."
                    className="flex-1 h-7 px-3 bg-background border border-border rounded-lg text-xs placeholder-textmuted text-textprimary focus:border-pm focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-7 px-3 bg-surface hover:bg-border/30 border border-border text-[10px] font-semibold text-textprimary rounded-lg"
                  >
                    Add
                  </button>
                </form>
              </div>
            </div>

            {/* Comments thread */}
            <div className="border-t border-border pt-4">
              <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-4">
                Comments feed
              </h4>

              {/* Composer */}
              <form onSubmit={handleAddComment} className="flex flex-col gap-2 mb-6">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Post a comment... (markdown is parse-enabled)"
                  rows={2}
                  className="w-full p-3 bg-background border border-border rounded-lg text-xs placeholder-textmuted text-textprimary focus:border-pm focus:outline-none resize-none font-normal"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="h-7 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-[10px] font-semibold rounded-lg"
                  >
                    Comment
                  </button>
                </div>
              </form>

              {/* Threaded Comments */}
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="border border-border rounded-lg p-3 bg-background/30 text-left">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <UserAvatar name={comment.author?.display_name || comment.author?.email} userId={comment.author_id} size="xs" />
                        <span className="text-[11px] font-semibold text-textprimary">
                          {comment.author?.display_name || comment.author?.email?.split('@')[0]}
                        </span>
                        <span className="text-[9px] text-textmuted font-mono">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setReplyingToId(comment.id);
                            setReplyContent('');
                          }}
                          className="text-[9px] text-textmuted hover:text-textprimary"
                        >
                          Reply
                        </button>
                        {comment.author_id === userId && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-[9px] text-danger hover:underline"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-textprimary whitespace-pre-wrap">{comment.content}</p>

                    {/* Replies list */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-3 pl-4 border-l border-border space-y-3">
                        {comment.replies.map((reply) => (
                          <div key={reply.id} className="text-left">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-semibold text-textprimary">
                                  {reply.author?.display_name || reply.author?.email?.split('@')[0]}
                                </span>
                                <span className="text-[8px] text-textmuted font-mono">
                                  {new Date(reply.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              {reply.author_id === userId && (
                                <button
                                  onClick={() => handleDeleteComment(reply.id)}
                                  className="text-[8px] text-danger hover:underline"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-textprimary whitespace-pre-wrap">{reply.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply Form */}
                    {replyingToId === comment.id && (
                      <div className="mt-3 pl-4 border-l border-border flex flex-col gap-1.5">
                        <input
                          type="text"
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="Type reply..."
                          className="h-7 px-3 bg-background border border-border rounded-lg text-xs placeholder-textmuted text-textprimary focus:border-pm focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => setReplyingToId(null)}
                            className="h-6 px-2 border border-border text-[9px] font-semibold rounded-lg text-textprimary"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleAddReply(comment.id)}
                            className="h-6 px-2 bg-textprimary text-background text-[9px] font-semibold rounded-lg"
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'meta' && (
          <div className="p-5 space-y-6">
            {/* Properties Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Status
                </label>
                <select
                  value={task.status}
                  onChange={(e) => handleUpdateField({ status: e.target.value as TaskStatus }, 'updated_status', task.status, e.target.value)}
                  className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="backlog">Backlog</option>
                  <option value="todo">Todo</option>
                  <option value="in_progress">In Progress</option>
                  <option value="in_review">In Review</option>
                  <option value="done">Done</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Priority
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => handleUpdateField({ priority: e.target.value as TaskPriority }, 'updated_priority', task.priority, e.target.value)}
                  className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="none">No priority</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Assignee
                </label>
                <select
                  value={task.assignee_id ?? ''}
                  onChange={(e) => handleUpdateField({ assignee_id: e.target.value || null }, 'assigned_task', task.assignee_id, e.target.value || null)}
                  className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.display_name || m.user_id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Story Points
                </label>
                <input
                  type="number"
                  value={task.estimate_points ?? ''}
                  onChange={(e) => handleUpdateField({ estimate_points: e.target.value ? Number(e.target.value) : null }, 'updated_estimate', task.estimate_points, e.target.value ? Number(e.target.value) : null)}
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Sprint Track
                </label>
                <select
                  value={task.sprint_id ?? ''}
                  onChange={(e) => handleUpdateField({ sprint_id: e.target.value || null }, 'linked_sprint', task.sprint_id, e.target.value || null)}
                  className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="">No sprint</option>
                  {sprints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Epic Link
                </label>
                <select
                  value={task.epic_id ?? ''}
                  onChange={(e) => handleUpdateField({ epic_id: e.target.value || null }, 'linked_epic', task.epic_id, e.target.value || null)}
                  className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="">No epic</option>
                  {epics.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={task.due_date ?? ''}
                  onChange={(e) => handleUpdateField({ due_date: e.target.value || null }, 'updated_duedate', task.due_date, e.target.value || null)}
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                />
              </div>
            </div>

            {/* Labels Manager in properties */}
            <div>
              <label className="block text-[9px] font-semibold text-textmuted uppercase tracking-wider mb-2">
                Task Labels
              </label>
              <div className="flex flex-wrap gap-1.5">
                {allLabels.map((label) => {
                  const isAssigned = taskLabels.some((l: any) => l.id === label.id);
                  return (
                    <button
                      key={label.id}
                      type="button"
                      onClick={() => handleLabelToggle(label.id, isAssigned)}
                      className={`h-6 px-2 rounded-lg text-[10px] font-semibold border flex items-center gap-1.5 transition-all ${
                        isAssigned
                          ? 'text-white border-transparent'
                          : 'border-border text-textmuted hover:text-textprimary'
                      }`}
                      style={{ backgroundColor: isAssigned ? label.color : 'transparent' }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: label.color }} />
                      {label.name}
                    </button>
                  );
                })}
                {allLabels.length === 0 && (
                  <p className="text-[10px] text-textmuted">No labels defined for project.</p>
                )}
              </div>
            </div>

            {/* Task Relations */}
            <div className="border-t border-border pt-4">
              <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-2">
                Task Relations
              </h4>

              {/* Current relations */}
              <div className="space-y-1.5 mb-3">
                {relations.asSource.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-2 bg-background/50 rounded-lg text-xs">
                    <span className="font-mono text-[10px] text-pm">
                      {r.relation_type.replace(/_/g, ' ')} ENG-{r.related_task.sequence_number}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRelation(r.related_task.id, r.relation_type)}
                      className="text-[9px] text-danger hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {relations.asTarget.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-2 bg-background/50 rounded-lg text-xs">
                    <span className="font-mono text-[10px] text-designer">
                      ENG-{r.related_task.sequence_number} blocks this
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRelation(r.related_task.id, r.relation_type)}
                      className="text-[9px] text-danger hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Relation Form */}
              <form onSubmit={handleAddRelation} className="flex items-center gap-2">
                <select
                  value={relationType}
                  onChange={(e: any) => setRelationType(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-border bg-background text-[10px] text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="relates_to">Relates To</option>
                  <option value="blocks">Blocks</option>
                  <option value="is_blocked_by">Blocked By</option>
                  <option value="duplicates">Duplicates</option>
                </select>

                <select
                  value={selectedRelationTarget}
                  onChange={(e) => setSelectedRelationTarget(e.target.value)}
                  className="flex-1 h-8 px-2 rounded-lg border border-border bg-background text-[10px] text-textprimary focus:border-pm focus:outline-none"
                >
                  <option value="">Select task...</option>
                  {otherTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      ENG-{t.sequence_number} - {t.title.slice(0, 30)}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={!selectedRelationTarget}
                  className="h-8 px-3 bg-surface hover:bg-border/30 border border-border text-[10px] font-semibold text-textprimary rounded-lg disabled:opacity-50"
                >
                  Link
                </button>
              </form>
            </div>

            {/* Custom Fields inline editor */}
            {customFields.length > 0 && (
              <div className="border-t border-border pt-4">
                <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-3">
                  Custom Fields
                </h4>
                <div className="space-y-3">
                  {customFields.map((field) => (
                    <div key={field.id} className="grid grid-cols-3 items-center gap-2 text-xs">
                      <span className="text-textmuted truncate font-medium">{field.name}</span>
                      <div className="col-span-2">
                        {field.field_type === 'checkbox' ? (
                          <input
                            type="checkbox"
                            checked={!!field.value?.value}
                            onChange={(e) => handleCustomFieldChange(field.id, e.target.checked)}
                            className="rounded border-border bg-background focus:ring-0 text-pm h-3.5 w-3.5"
                          />
                        ) : field.field_type === 'number' ? (
                          <input
                            type="number"
                            value={(field.value?.value as number) ?? ''}
                            onChange={(e) => handleCustomFieldChange(field.id, e.target.value ? Number(e.target.value) : null)}
                            className="w-full h-7 px-2 rounded border border-border bg-background text-xs text-textprimary focus:outline-none focus:border-pm"
                          />
                        ) : (
                          <input
                            type="text"
                            value={(field.value?.value as string) ?? ''}
                            onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
                            className="w-full h-7 px-2 rounded border border-border bg-background text-xs text-textprimary focus:outline-none focus:border-pm"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'files' && (
          <div className="p-5 space-y-6">
            {/* File upload zone */}
            <div>
              <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-2">
                Task Attachments
              </h4>
              <p className="text-[10px] text-textmuted mb-4">Files are stored securely in browser local storage</p>

              {uploadError && (
                <div className="mb-3 text-[10px] bg-danger/10 border border-danger/20 text-danger rounded p-2">
                  {uploadError}
                </div>
              )}

              <div className="border border-dashed border-border rounded-xl p-4 text-center bg-background/50 hover:bg-border/10 transition-colors cursor-pointer relative">
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <span className="text-xl text-textmuted">↑</span>
                <span className="text-[10px] block text-textprimary font-medium mt-1">
                  Upload file (Max size 1.5MB)
                </span>
              </div>

              {/* Uploaded items grid */}
              {attachments.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {attachments.map((file) => (
                    <div
                      key={file.id}
                      className="border border-border bg-background/30 rounded-lg p-2.5 flex items-center justify-between text-left min-w-0"
                    >
                      <div className="min-w-0 flex-1 mr-2">
                        <p className="text-xs text-textprimary font-medium truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-[9px] text-textmuted font-mono mt-0.5">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <a
                          href={file.dataUrl}
                          download={file.name}
                          className="text-[10px] text-pm hover:underline"
                        >
                          ⇩
                        </a>
                        <button
                          onClick={() => handleDeleteAttachment(file.id)}
                          className="text-[10px] text-danger hover:underline"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Audit Log Activities */}
            <div className="border-t border-border pt-5">
              <h4 className="text-[10px] font-bold text-textmuted uppercase tracking-wider mb-4">
                Activity log
              </h4>

              <div className="space-y-4">
                {activities.map((act) => (
                  <div key={act.id} className="text-left text-xs flex gap-2">
                    <span className="text-textmuted font-mono shrink-0">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div className="text-textprimary leading-tight">
                      <span className="font-semibold">
                        {members.find((m) => m.user_id === act.actor_id)?.display_name || 'User'}{' '}
                      </span>
                      {act.action === 'updated_status' && (
                        <span>
                          changed status from <code className="bg-border/40 px-1 rounded font-mono text-[10px]">{act.old_value as string}</code> to <code className="bg-border/40 px-1 rounded font-mono text-[10px]">{act.new_value as string}</code>
                        </span>
                      )}
                      {act.action === 'updated_priority' && (
                        <span>
                          changed priority from <code className="bg-border/40 px-1 rounded font-mono text-[10px]">{act.old_value as string}</code> to <code className="bg-border/40 px-1 rounded font-mono text-[10px]">{act.new_value as string}</code>
                        </span>
                      )}
                      {act.action === 'updated_title' && (
                        <span>
                          renamed task from &quot;{act.old_value as string}&quot; to &quot;{act.new_value as string}&quot;
                        </span>
                      )}
                      {act.action === 'assigned_task' && (
                        <span>
                          assigned task to{' '}
                          <span className="font-semibold">
                            {act.new_value
                              ? members.find((m) => m.user_id === act.new_value)?.display_name || (act.new_value as string).slice(0, 8)
                              : 'unassigned'}
                          </span>
                        </span>
                      )}
                      {act.action === 'added_subtask' && (
                        <span>
                          added checklist subtask &quot;{act.new_value as string}&quot;
                        </span>
                      )}
                      {act.action === 'updated_description' && <span>updated description</span>}
                      {act.action === 'linked_sprint' && <span>updated sprint schedule</span>}
                      {act.action === 'linked_epic' && <span>updated epic milestones</span>}
                      {act.action === 'updated_duedate' && <span>changed due date</span>}
                    </div>
                  </div>
                ))}
                {activities.length === 0 && (
                  <p className="text-[10px] text-textmuted">No recorded activities for this task.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
