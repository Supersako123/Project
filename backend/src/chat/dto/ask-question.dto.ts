import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AskQuestionDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({
    message: 'Enter a question between 1 and 2,000 characters.',
  })
  @MaxLength(2000, {
    message: 'Enter a question between 1 and 2,000 characters.',
  })
  question!: string;
}
