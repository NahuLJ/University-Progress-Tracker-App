import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Request,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UsuariosService } from './usuarios.service';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { InscribirCarreraDto } from './dto/inscribir-carrera.dto';
import { FiltrarUsuariosDto } from './dto/filtrar-usuarios.dto';
import { JwtAuthGuard } from '../auth/auth.guard';

@ApiTags('Usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuarios (admin)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    enum: ['nombre', 'email', 'fechaRegistro'],
  })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'] })
  @ApiQuery({ name: 'incluirInactivos', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiResponse({ status: 200, description: 'Lista paginada de usuarios' })
  async listar(@Query() query?: FiltrarUsuariosDto) {
    return this.usuariosService.listar(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener perfil de usuario' })
  @ApiResponse({ status: 200, description: 'Datos del usuario' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async obtenerPerfil(@Param('id') id: number) {
    return this.usuariosService.obtenerDetalle(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar perfil de usuario' })
  @ApiResponse({ status: 200, description: 'Perfil actualizado' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async actualizarPerfil(
    @Param('id') id: number,
    @Body() dto: ActualizarUsuarioDto,
  ) {
    return this.usuariosService.actualizarPerfil(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Desactivar usuario (baja lógica)' })
  @ApiResponse({ status: 200, description: 'Usuario desactivado' })
  @ApiResponse({
    status: 400,
    description:
      'No podés desactivar tu propia cuenta / el usuario ya está inactivo',
  })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async eliminar(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { usuarioId: number } },
  ) {
    await this.usuariosService.eliminar(id, req.user.usuarioId);
    return { message: 'Usuario desactivado exitosamente' };
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restaurar usuario desactivado' })
  @ApiResponse({ status: 200, description: 'Usuario restaurado' })
  @ApiResponse({ status: 400, description: 'El usuario ya está activo' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  async restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.restaurar(id);
  }

  @Get(':id/carreras')
  @ApiOperation({ summary: 'Obtener carreras del usuario' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 12 })
  @ApiResponse({ status: 200, description: 'Lista paginada de carreras' })
  async obtenerCarreras(
    @Param('id', ParseIntPipe) id: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(12), ParseIntPipe) limit: number,
  ) {
    return this.usuariosService.obtenerCarreras(id, page, limit);
  }

  @Get(':id/carreras-activas')
  @ApiOperation({
    summary: 'Obtener carreras activas del usuario (sin soft delete)',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 12 })
  @ApiResponse({
    status: 200,
    description: 'Lista paginada de carreras activas',
  })
  async obtenerCarrerasActivas(
    @Param('id', ParseIntPipe) id: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(12), ParseIntPipe) limit: number,
  ) {
    return this.usuariosService.obtenerCarrerasActivas(id, page, limit);
  }

  @Get(':id/carreras-inactivas')
  @ApiOperation({
    summary: 'Obtener carreras inactivas (desinscriptas) del usuario',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 12 })
  @ApiResponse({
    status: 200,
    description: 'Lista paginada de carreras inactivas',
  })
  async obtenerCarrerasInactivas(
    @Param('id', ParseIntPipe) id: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(12), ParseIntPipe) limit: number,
  ) {
    return this.usuariosService.obtenerCarrerasInactivas(id, page, limit);
  }

  @Post(':id/carreras')
  @ApiOperation({ summary: 'Inscribir usuario en una carrera' })
  @ApiResponse({ status: 201, description: 'Inscripción creada' })
  @ApiResponse({ status: 400, description: 'Ya está inscripto' })
  @ApiResponse({ status: 404, description: 'Carrera no encontrada' })
  async inscribirCarrera(
    @Param('id') id: number,
    @Body() dto: InscribirCarreraDto,
  ) {
    return this.usuariosService.inscribirCarrera(id, dto);
  }

  @Delete(':id/carreras/:usuarioCarreraId')
  @ApiOperation({
    summary: 'Desactivar inscripción en una carrera (soft delete)',
  })
  @ApiResponse({ status: 200, description: 'Inscripción desactivada' })
  @ApiResponse({ status: 404, description: 'Inscripción no encontrada' })
  async desactivarCarrera(
    @Param('id') id: number,
    @Param('usuarioCarreraId') usuarioCarreraId: number,
  ) {
    await this.usuariosService.desactivarCarrera(id, usuarioCarreraId);
    return { message: 'Inscripción desactivada exitosamente' };
  }

  @Patch(':id/carreras/:usuarioCarreraId/reactivar')
  @ApiOperation({ summary: 'Reactivar inscripción desactivada (soft delete)' })
  @ApiResponse({ status: 200, description: 'Inscripción reactivada' })
  @ApiResponse({ status: 404, description: 'Inscripción no encontrada' })
  @ApiResponse({ status: 400, description: 'La inscripción ya está activa' })
  async reactivarCarrera(
    @Param('id') id: number,
    @Param('usuarioCarreraId') usuarioCarreraId: number,
  ) {
    return this.usuariosService.reactivarCarrera(id, usuarioCarreraId);
  }

  @Delete(':id/carreras/:usuarioCarreraId/definitivo')
  @ApiOperation({
    summary:
      'Eliminar inscripción definitivamente (hard delete) - elimina progreso y planificación',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscripción eliminada definitivamente',
  })
  @ApiResponse({ status: 404, description: 'Inscripción no encontrada' })
  async eliminarCarreraDefinitivamente(
    @Param('id') id: number,
    @Param('usuarioCarreraId') usuarioCarreraId: number,
  ) {
    await this.usuariosService.eliminarCarreraDefinitivamente(
      id,
      usuarioCarreraId,
    );
    return { message: 'Inscripción eliminada definitivamente' };
  }
}
