
import { PartialType, OmitType } from '@nestjs/mapped-types';
import {
  IsOptional,
  ValidateIf,
  IsUUID,
  IsString,
  MaxLength,
  Matches,
  IsEnum,
  IsDateString,
} from 'class-validator';
import { CreateTaskDto } from './create-task.dto';
import { TaskStatus } from '../../../shared/enums/task-status.enum';
import { TaskPriority } from '../../../shared/enums/task-priority.enum';

/** Allows assignedTo: null to clear assignee. */
export class UpdateTaskDto extends PartialType(
  OmitType(CreateTaskDto, ['assignedTo', 'githubIssueUrl'] as const),
) {
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined && v !== '')
  @IsUUID()
  assignedTo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/issues\/[1-9][0-9]*\/?$/, {
    message: 'GitHub issue link must be a github.com issue URL',
  })
  githubIssueUrl?: string | null;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
