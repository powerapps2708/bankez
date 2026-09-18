class_name Art3D
extends Object

static func tex(file: String) -> Texture2D:
	return load("res://assets/rainy/%s" % file) as Texture2D


static func mat(file: String, rough: float = 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = tex(file)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	m.roughness = rough
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
	return m


static func picture(parent: Node3D, file: String, size: Vector2, pos: Vector3, y_rot: float, hole: Vector4 = Vector4.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	mi.mesh = q
	var sh := ShaderMaterial.new()
	sh.shader = load("res://shaders/paint_cut.gdshader")
	sh.set_shader_parameter("albedo_tex", tex(file))
	sh.set_shader_parameter("roughness", 0.7)
	sh.set_shader_parameter("hole", hole)
	mi.material_override = sh
	mi.position = pos
	mi.rotation.y = y_rot
	parent.add_child(mi)
	return mi


static func wrap(file: String, rough: float = 0.65, uv: float = 2.2, wet: float = 0.35) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = tex(file)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	m.roughness = rough
	m.metallic = wet * 0.08
	m.uv1_scale = Vector3(uv, uv, uv)
	m.cull_mode = BaseMaterial3D.CULL_BACK
	m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_PIXEL
	return m


static func box(parent: Node3D, size: Vector3, pos: Vector3, mat: Material, rot: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.rotation = rot
	parent.add_child(mi)
	return mi


static func quad(parent: Node3D, file: String, size: Vector2, pos: Vector3, y_rot: float, rough: float = 0.72) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	mi.mesh = q
	mi.material_override = mat(file, rough)
	mi.position = pos
	mi.rotation.y = y_rot
	parent.add_child(mi)
	return mi


static func flat(parent: Node3D, file: String, size: Vector2, pos: Vector3, yaw: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	mi.mesh = q
	var m := mat(file, 0.35)
	m.roughness = 0.35
	mi.material_override = m
	mi.position = pos
	mi.rotation = Vector3(-PI * 0.5, yaw, 0)
	mi.sorting_offset = 0.8
	parent.add_child(mi)
	return mi


static func ground(parent: Node3D, file: String, size: Vector2, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = size
	mi.mesh = q
	var m := mat(file, 0.16)
	m.uv1_scale = Vector3(size.x * 0.18, size.y * 0.18, 1)
	m.metallic = 0.08
	mi.material_override = m
	mi.position = pos
	mi.rotation.x = -PI * 0.5
	parent.add_child(mi)
	return mi


static func box_body(parent: Node3D, pos: Vector3, size: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.position = pos
	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	col.shape = box
	body.add_child(col)
	parent.add_child(body)
	return body
