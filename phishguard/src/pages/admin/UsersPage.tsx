import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, UserPlus, UserCheck, UserX, X } from 'lucide-react';
import { TableSkeleton } from '../../components/SkeletonLoader';
import { useToast } from '../../context/ToastContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { apiRequest } from '../../services/api';
import { User } from '../../types';

interface UserFormState {
  full_name: string;
  email: string;
  password: string;
  role: 'admin' | 'learner';
  department: string;
  user_type: 'student' | 'faculty' | 'staff' | 'employee';
  batch_or_grade: string;
}

const EMPTY_USER_FORM: UserFormState = {
  full_name: '',
  email: '',
  password: '',
  role: 'learner',
  department: 'CSE',
  user_type: 'student',
  batch_or_grade: '',
};

export function UsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [roleFilter, setRoleFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [userTypeFilter, setUserTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_USER_FORM);
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'all') params.set('role', roleFilter);
      if (departmentFilter !== 'all') params.set('department', departmentFilter);
      if (userTypeFilter !== 'all') params.set('user_type', userTypeFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiRequest<{ users: User[]; departments: string[] }>(
        `/api/admin/users?${params.toString()}`
      );
      setUsers(res.users);
      setDepartments(res.departments);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, departmentFilter, userTypeFilter, search, showToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openAddModal = () => {
    setEditingUser(null);
    setForm(EMPTY_USER_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setForm({
      full_name: u.full_name,
      email: u.email,
      password: '',
      role: u.role,
      department: u.department || '',
      user_type: u.user_type || 'student',
      batch_or_grade: u.batch_or_grade || '',
    });
    setModalOpen(true);
  };

  const handleToggleActive = async (u: User) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: u.is_active !== 1 }),
      });
      showToast(
        `${u.full_name} ${u.is_active === 1 ? 'deactivated' : 'activated'}.`,
        'success'
      );
      fetchUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update user', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        await apiRequest(`/api/admin/users/${editingUser.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            full_name: form.full_name,
            role: form.role,
            department: form.department || null,
            user_type: form.user_type,
            batch_or_grade: form.batch_or_grade || null,
            ...(form.password ? { password: form.password } : {}),
          }),
        });
        showToast('User updated successfully.', 'success');
      } else {
        await apiRequest('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            full_name: form.full_name,
            email: form.email,
            password: form.password,
            role: form.role,
            department: form.department || null,
            user_type: form.user_type,
            batch_or_grade: form.batch_or_grade || null,
          }),
        });
        showToast('User created successfully.', 'success');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save user', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Users & Departments"
      subtitle="Manage learner rosters, department assignments, and administrator access"
      actions={
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add User</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="rounded-xl bg-white border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="usr-search" className="block text-xs font-medium text-slate-600 mb-1">
              Search Name or Email
            </label>
            <input
              id="usr-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users…"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-role" className="block text-xs font-medium text-slate-600 mb-1">
              Role
            </label>
            <select
              id="usr-role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="all">All Roles</option>
              <option value="learner">Learner</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="usr-dept" className="block text-xs font-medium text-slate-600 mb-1">
              Department
            </label>
            <select
              id="usr-dept"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="usr-type" className="block text-xs font-medium text-slate-600 mb-1">
              User Type
            </label>
            <select
              id="usr-type"
              value={userTypeFilter}
              onChange={(e) => setUserTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="all">All Types</option>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="staff">Staff</option>
              <option value="employee">Employee</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : users.length === 0 ? (
          <div className="rounded-xl bg-white border border-slate-200 p-12 text-center text-sm text-slate-500">
            No users match your filters.
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Type / Cohort</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{u.full_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-700">{u.role}</td>
                      <td className="py-3 px-4 text-slate-700">{u.department || '—'}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <span className="capitalize">{u.user_type || '—'}</span>
                        {u.batch_or_grade ? ` · ${u.batch_or_grade}` : ''}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium border ${
                            u.is_active === 1
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {u.is_active === 1 ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            aria-label={`Edit ${u.full_name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            aria-label={`${u.is_active === 1 ? 'Deactivate' : 'Activate'} ${u.full_name}`}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium ${
                              u.is_active === 1
                                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {u.is_active === 1 ? (
                              <>
                                <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit User Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingUser ? 'Edit user' : 'Add user'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingUser ? `Edit ${editingUser.full_name}` : 'Add New User'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close user modal"
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingUser)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {editingUser ? 'New Password (leave blank to keep unchanged)' : 'Password'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as 'admin' | 'learner' })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="learner">Learner</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">User Type</label>
                  <select
                    value={form.user_type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        user_type: e.target.value as 'student' | 'faculty' | 'staff' | 'employee',
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="staff">Staff</option>
                    <option value="employee">Employee</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g., CSE"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Batch or Grade
                  </label>
                  <input
                    value={form.batch_or_grade}
                    onChange={(e) => setForm({ ...form, batch_or_grade: e.target.value })}
                    placeholder="e.g., B.Tech 2027"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
