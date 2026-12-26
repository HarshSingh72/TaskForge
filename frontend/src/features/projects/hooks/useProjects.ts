'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  projectsApi,
  type CreateProjectPayload,
  type UpdateProjectPayload,
} from '@/lib/api/projects.api';
import { useOrgWorkspaceContext } from '@/features/organizations/hooks/useOrgWorkspaceContext';
import { useAuthStore } from '@/store/auth.store';
import type { ApiResponse, PaginationParams, Project } from '@/types';

export interface ProjectListParams extends PaginationParams {
  search?: string;
}

function normalizeParams(params?: ProjectListParams): ProjectListParams | undefined {
  if (!params) return undefined;
  return {
    ...params,
    search: params.search?.trim() || undefined,
  };
}

export const projectKeys = {
  all: ['projects'] as const,
  list: (params?: ProjectListParams) => ['projects', 'list', normalizeParams(params)] as const,
  allPages: (organizationId: string | null, limit: number) =>
    ['projects', 'all-pages', { organizationId, limit }] as const,
  detail: (id: string) => ['projects', 'detail', id] as const,
};

export function useProjects(params?: ProjectListParams) {
  const normalized = normalizeParams(params);
  const { hasValidOrgContext } = useOrgWorkspaceContext();

  return useQuery({
    queryKey: projectKeys.list(normalized),
    queryFn: () => projectsApi.list(normalized).then((r) => r.data),
    enabled: hasValidOrgContext,
  });
}

export function useAllProjects(limit = 100) {
  const { hasValidOrgContext } = useOrgWorkspaceContext();
  const organizationId = useAuthStore((state) => state.currentOrganizationId);

  return useQuery<ApiResponse<Project[]>>({
    queryKey: projectKeys.allPages(organizationId, limit),
    queryFn: async () => {
      const firstResponse = await projectsApi.list({ page: 1, limit });
      const first = firstResponse.data;
      const firstProjects = first.data ?? [];
      const total = first.meta?.total ?? firstProjects.length;
      const totalPages = Math.ceil(total / limit);

      if (totalPages <= 1) {
        return { ...first, data: firstProjects };
      }

      const remainingPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          projectsApi
            .list({ page: index + 2, limit })
            .then((response) => response.data),
        ),
      );

      return {
        ...first,
        data: [
          ...firstProjects,
          ...remainingPages.flatMap((page) => page.data ?? []),
        ],
        meta: { ...first.meta, page: 1, total },
      };
    },
    enabled: hasValidOrgContext && limit > 0,
  });
}

export function useProject(id: string) {
  const { hasValidOrgContext } = useOrgWorkspaceContext();

  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => projectsApi.getById(id).then((r) => r.data.data!),
    enabled: !!id && hasValidOrgContext,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) => projectsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProjectPayload }) =>
      projectsApi.update(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(id) });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
