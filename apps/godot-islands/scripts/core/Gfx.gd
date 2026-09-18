class_name Gfx
extends Object

## Procedural textures and draw helpers. Props can later swap these
## for authored sprites without touching gameplay.

static var _glow: ImageTexture
static var _cache: Dictionary = {}
static var _water_mat: ShaderMaterial


static func shared_glow() -> ImageTexture:
	if _glow == null:
		_glow = _radial(96, Color.WHITE)
	return _glow


static func wood() -> ImageTexture:
	return _cached("wood", func() -> ImageTexture:
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var grain := sin((y + sin(x * 0.11) * 6.0) * 0.42)
				var knot := 0.0
				var d := Vector2(x - 44, y - 18).length()
				if d < 7.0:
					knot = (1.0 - d / 7.0) * 0.22
				var t := 0.42 + grain * 0.08 + knot
				img.set_pixel(x, y, Color(0.42 * t + 0.08, 0.26 * t + 0.04, 0.14 * t + 0.03))
		return ImageTexture.create_from_image(img)
	)


static func mud() -> ImageTexture:
	return _cached("mud", func() -> ImageTexture:
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var n := _hash(x, y)
				var wet := 0.18 + n * 0.12
				img.set_pixel(x, y, Color(0.22 + wet * 0.08, 0.16 + n * 0.04, 0.09))
		return ImageTexture.create_from_image(img)
	)


static func water() -> ImageTexture:
	return _cached("water", func() -> ImageTexture:
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var band := 0.5 + 0.5 * sin(y * 0.28 + x * 0.06)
				img.set_pixel(x, y, Color(0.08 + band * 0.06, 0.2 + band * 0.1, 0.28 + band * 0.12, 0.88))
		return ImageTexture.create_from_image(img)
	)


static func grass() -> ImageTexture:
	return _cached("grass", func() -> ImageTexture:
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var n := _hash(x, y)
				var blade := 0.5 + 0.5 * sin(x * 0.9 + y * 0.15)
				var c := 0.14 + n * 0.08 + blade * 0.05
				img.set_pixel(x, y, Color(0.12 + c * 0.22, 0.28 + c * 0.18, 0.16 + c * 0.08))
		return ImageTexture.create_from_image(img)
	)


static func bark() -> ImageTexture:
	return _cached("bark", func() -> ImageTexture:
		var img := Image.create(48, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 48:
				var n: float = _hash(x, y)
				var ridge: float = abs(sin(float(x) * 0.55 + n))
				var t: float = 0.28 + ridge * 0.16 + n * 0.06
				img.set_pixel(x, y, Color(0.32 * t + 0.08, 0.2 * t + 0.04, 0.1 * t + 0.02))
		return ImageTexture.create_from_image(img)
	)


static func moss() -> ImageTexture:
	return _cached("moss", func() -> ImageTexture:
		var img := Image.create(48, 48, false, Image.FORMAT_RGBA8)
		for y in 48:
			for x in 48:
				var n := _hash(x * 2, y * 3)
				img.set_pixel(x, y, Color(0.16 + n * 0.1, 0.32 + n * 0.12, 0.14 + n * 0.06, 0.85))
		return ImageTexture.create_from_image(img)
	)


static func night_sky() -> ImageTexture:
	return _cached("sky", func() -> ImageTexture:
		var img := Image.create(8, 128, false, Image.FORMAT_RGBA8)
		for y in 128:
			var t := float(y) / 128.0
			var c := Color(0.18, 0.28, 0.36).lerp(Color(0.32, 0.42, 0.48), t)
			for x in 8:
				img.set_pixel(x, y, c)
		return ImageTexture.create_from_image(img)
	)


static func lava() -> ImageTexture:
	return _cached("lava", func() -> ImageTexture:
		var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var band := 0.5 + 0.5 * sin(y * 0.34 + x * 0.08)
				var n := _hash(x, y)
				img.set_pixel(x, y, Color(0.55 + band * 0.28 + n * 0.08, 0.16 + band * 0.12, 0.04 + n * 0.04, 0.94))
		return ImageTexture.create_from_image(img)
	)


static func canyon_sky() -> ImageTexture:
	return _cached("canyon_sky", func() -> ImageTexture:
		var img := Image.create(8, 128, false, Image.FORMAT_RGBA8)
		for y in 128:
			var t := float(y) / 128.0
			var c := Color(0.28, 0.1, 0.08).lerp(Color(0.62, 0.28, 0.12), t)
			for x in 8:
				img.set_pixel(x, y, c)
		return ImageTexture.create_from_image(img)
	)


static func ember() -> ImageTexture:
	return _cached("ember", func() -> ImageTexture:
		var img := Image.create(8, 8, false, Image.FORMAT_RGBA8)
		for y in 8:
			for x in 8:
				var d := Vector2(x - 3.5, y - 3.5).length() / 4.0
				var a := clampf(1.0 - d, 0.0, 1.0)
				img.set_pixel(x, y, Color(1.0, 0.45 + a * 0.3, 0.12, a * 0.9))
		return ImageTexture.create_from_image(img)
	)


static func raindrop() -> ImageTexture:
	return _cached("drop", func() -> ImageTexture:
		var img := Image.create(6, 18, false, Image.FORMAT_RGBA8)
		for y in 18:
			for x in 6:
				var cx := (x - 2.5) / 2.5
				var cy := (y - 4.0) / 14.0
				var a := clampf(1.0 - (cx * cx + cy * cy * 0.35), 0.0, 1.0)
				a *= 0.55 if y > 4 else 0.85
				img.set_pixel(x, y, Color(0.78, 0.88, 0.96, a))
		return ImageTexture.create_from_image(img)
	)


static func blob(parent: Node2D, center: Vector2, rx: float, ry: float, color: Color, z: int = 0, sides: int = 22) -> Polygon2D:
	var pts := PackedVector2Array()
	for i in sides:
		var a := TAU * i / float(sides)
		var wob := 0.86 + 0.14 * sin(a * 3.0 + rx)
		pts.append(center + Vector2(cos(a) * rx * wob, sin(a) * ry * wob))
	return poly(parent, pts, color, z)


static func water_shader() -> ShaderMaterial:
	if _water_mat != null:
		return _water_mat
	var sh := Shader.new()
	sh.code = """
shader_type canvas_item;
void fragment() {
	vec2 uv = UV;
	float w = sin(uv.x * 14.0 + TIME * 1.6) * 0.018 + sin(uv.y * 9.0 - TIME * 0.9) * 0.01;
	vec4 c = texture(TEXTURE, uv + vec2(w, TIME * 0.025));
	float glint = pow(0.5 + 0.5 * sin(uv.x * 22.0 + TIME * 2.2 + uv.y * 6.0), 8.0) * 0.18;
	COLOR = vec4(c.rgb + vec3(glint * 0.7, glint, glint * 1.1), c.a);
}
"""
	_water_mat = ShaderMaterial.new()
	_water_mat.shader = sh
	return _water_mat


static func leaf() -> ImageTexture:
	return _cached("leaf", func() -> ImageTexture:
		return _radial(64, Color(0.22, 0.42, 0.2))
	)


static func stone() -> ImageTexture:
	return _cached("stone", func() -> ImageTexture:
		var img := Image.create(48, 48, false, Image.FORMAT_RGBA8)
		for y in 48:
			for x in 48:
				var n := _hash(x, y)
				var c := 0.22 + n * 0.16
				img.set_pixel(x, y, Color(c, c * 0.98, c * 0.92))
		return ImageTexture.create_from_image(img)
	)


static func paper() -> ImageTexture:
	return _cached("paper", func() -> ImageTexture:
		var img := Image.create(48, 48, false, Image.FORMAT_RGBA8)
		for y in 48:
			for x in 48:
				var n := _hash(x * 3, y * 2)
				img.set_pixel(x, y, Color(0.72 + n * 0.08, 0.62 + n * 0.05, 0.4))
		return ImageTexture.create_from_image(img)
	)


static func poly(parent: Node2D, pts: PackedVector2Array, color: Color, z: int = 0) -> Polygon2D:
	var n := Polygon2D.new()
	n.polygon = pts
	n.color = color
	n.z_index = z
	parent.add_child(n)
	return n


static func oval(parent: Node2D, center: Vector2, rx: float, ry: float, color: Color, z: int = 0, sides: int = 18) -> Polygon2D:
	var pts := PackedVector2Array()
	for i in sides:
		var a := TAU * i / float(sides)
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	return poly(parent, pts, color, z)


static func box(parent: Node, pos: Vector2, size: Vector2, color: Color, z: int = 0, tex: Texture2D = null) -> Sprite2D:
	var s := Sprite2D.new()
	s.centered = false
	s.position = pos
	s.z_index = z
	s.texture = tex if tex else _solid(color)
	s.modulate = color if tex else Color.WHITE
	s.scale = Vector2(size.x / float(s.texture.get_width()), size.y / float(s.texture.get_height()))
	parent.add_child(s)
	return s


static func glow_light(parent: Node2D, pos: Vector2, color: Color, energy: float, scale: float) -> PointLight2D:
	var light := PointLight2D.new()
	light.position = pos
	light.color = color
	light.energy = energy
	light.texture = shared_glow()
	light.texture_scale = scale
	light.enabled = GameState.quality != "low"
	parent.add_child(light)
	return light


static func blocker(parent: Node2D, local_rect: Rect2) -> StaticBody2D:
	var body := StaticBody2D.new()
	body.position = local_rect.position
	var shape := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = local_rect.size
	shape.shape = rect
	shape.position = local_rect.size * 0.5
	body.add_child(shape)
	parent.add_child(body)
	return body


static func _cached(key: String, make: Callable) -> ImageTexture:
	if not _cache.has(key):
		_cache[key] = make.call()
	return _cache[key]


static func _radial(size: int, color: Color) -> ImageTexture:
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var mid := size * 0.5
	for y in size:
		for x in size:
			var d := Vector2(x - mid, y - mid).length() / mid
			var a := clampf(1.0 - d, 0.0, 1.0)
			a = a * a
			img.set_pixel(x, y, Color(color.r, color.g, color.b, a * color.a))
	return ImageTexture.create_from_image(img)


static func _solid(color: Color) -> ImageTexture:
	var key := "s%s" % color
	return _cached(key, func() -> ImageTexture:
		var img := Image.create(8, 8, false, Image.FORMAT_RGBA8)
		img.fill(color)
		return ImageTexture.create_from_image(img)
	)


static func _hash(x: int, y: int) -> float:
	var n := (x * 374761393 + y * 668265263) & 0x7fffffff
	return float(n % 1000) / 1000.0
