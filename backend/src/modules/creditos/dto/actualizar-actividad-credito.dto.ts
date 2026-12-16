import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ActualizarActividadCreditoDto {
  @ApiProperty({ required: false, example: 'Taller de liderazgo' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre?: string;

  @ApiProperty({ required: false, example: 'Taller presencial' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  @ApiProperty({ required: false, example: 0.5 })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  creditos?: number;
}
