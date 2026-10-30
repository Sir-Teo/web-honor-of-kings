#ifdef VERTEX
#version 300 es

#define HLSLCC_ENABLE_UNIFORM_BUFFERS 1
#if HLSLCC_ENABLE_UNIFORM_BUFFERS
#define UNITY_UNIFORM
#else
#define UNITY_UNIFORM uniform
#endif
#define UNITY_SUPPORTS_UNIFORM_LOCATION 1
#if UNITY_SUPPORTS_UNIFORM_LOCATION
#define UNITY_LOCATION(x) layout(location = x)
#define UNITY_BINDING(x) layout(binding = x, std140)
#else
#define UNITY_LOCATION(x)
#define UNITY_BINDING(x) layout(std140)
#endif
uniform 	vec4 hlslcc_mtx4x4unity_ObjectToWorld[4];
uniform 	vec4 hlslcc_mtx4x4unity_WorldToObject[4];
uniform 	vec4 hlslcc_mtx4x4unity_MatrixV[4];
uniform 	vec4 hlslcc_mtx4x4unity_MatrixVP[4];
uniform 	mediump vec3 _MainLightDir;
uniform 	vec4 _MainTex_ST;
uniform 	mediump vec4 _HightOffset;
uniform 	mediump vec3 _HeroEnvColor;
uniform 	mediump float _HeroEvnIntensity;
uniform 	mediump float _FresnelPow;
uniform 	mediump float _FresnelIntension;
uniform 	mediump vec4 _RimColor;
uniform 	mediump vec4 _HurtColor;
uniform 	mediump float _TriggerLevelOffset;
in highp vec4 in_POSITION0;
in highp vec2 in_TEXCOORD0;
in highp vec3 in_NORMAL0;
out mediump vec4 vs_TEXCOORD0;
out mediump vec4 vs_TEXCOORD1;
out mediump vec4 vs_TEXCOORD2;
out mediump vec3 vs_TEXCOORD3;
out mediump vec4 vs_TEXCOORD5;
out mediump vec3 vs_TEXCOORD6;
out highp vec3 vs_POSITIONWS0;
out highp vec3 vs_NORMAL0;
vec4 u_xlat0;
vec4 u_xlat1;
mediump vec3 u_xlat16_2;
mediump vec3 u_xlat16_5;
mediump float u_xlat16_8;
float u_xlat9;
void main()
{
    u_xlat0 = in_POSITION0.yyyy * hlslcc_mtx4x4unity_ObjectToWorld[1];
    u_xlat0 = hlslcc_mtx4x4unity_ObjectToWorld[0] * in_POSITION0.xxxx + u_xlat0;
    u_xlat0 = hlslcc_mtx4x4unity_ObjectToWorld[2] * in_POSITION0.zzzz + u_xlat0;
    u_xlat0 = u_xlat0 + hlslcc_mtx4x4unity_ObjectToWorld[3];
    u_xlat1 = u_xlat0.yyyy * hlslcc_mtx4x4unity_MatrixVP[1];
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[0] * u_xlat0.xxxx + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[2] * u_xlat0.zzzz + u_xlat1;
    u_xlat1 = hlslcc_mtx4x4unity_MatrixVP[3] * u_xlat0.wwww + u_xlat1;
    vs_POSITIONWS0.xyz = u_xlat0.xyz;
    gl_Position.z = _TriggerLevelOffset * -0.0399999991 + u_xlat1.z;
    gl_Position.xyw = u_xlat1.xyw;
    u_xlat0.xy = in_TEXCOORD0.xy * _MainTex_ST.xy + _MainTex_ST.zw;
    u_xlat0.zw = in_TEXCOORD0.xy;
    vs_TEXCOORD0 = u_xlat0;
    u_xlat0.xyz = hlslcc_mtx4x4unity_ObjectToWorld[1].yyy * hlslcc_mtx4x4unity_MatrixV[1].xyz;
    u_xlat0.xyz = hlslcc_mtx4x4unity_MatrixV[0].xyz * hlslcc_mtx4x4unity_ObjectToWorld[1].xxx + u_xlat0.xyz;
    u_xlat0.xyz = hlslcc_mtx4x4unity_MatrixV[2].xyz * hlslcc_mtx4x4unity_ObjectToWorld[1].zzz + u_xlat0.xyz;
    u_xlat0.xyz = hlslcc_mtx4x4unity_MatrixV[3].xyz * hlslcc_mtx4x4unity_ObjectToWorld[1].www + u_xlat0.xyz;
    u_xlat0.xyz = u_xlat0.xyz * in_NORMAL0.yyy;
    u_xlat1.xyz = hlslcc_mtx4x4unity_ObjectToWorld[0].yyy * hlslcc_mtx4x4unity_MatrixV[1].xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[0].xyz * hlslcc_mtx4x4unity_ObjectToWorld[0].xxx + u_xlat1.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[2].xyz * hlslcc_mtx4x4unity_ObjectToWorld[0].zzz + u_xlat1.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[3].xyz * hlslcc_mtx4x4unity_ObjectToWorld[0].www + u_xlat1.xyz;
    u_xlat0.xyz = u_xlat1.xyz * in_NORMAL0.xxx + u_xlat0.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_ObjectToWorld[2].yyy * hlslcc_mtx4x4unity_MatrixV[1].xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[0].xyz * hlslcc_mtx4x4unity_ObjectToWorld[2].xxx + u_xlat1.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[2].xyz * hlslcc_mtx4x4unity_ObjectToWorld[2].zzz + u_xlat1.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[3].xyz * hlslcc_mtx4x4unity_ObjectToWorld[2].www + u_xlat1.xyz;
    u_xlat0.xyz = u_xlat1.xyz * in_NORMAL0.zzz + u_xlat0.xyz;
    u_xlat9 = dot(u_xlat0.xyz, u_xlat0.xyz);
    u_xlat9 = inversesqrt(u_xlat9);
    u_xlat0.xyz = vec3(u_xlat9) * u_xlat0.xyz;
    u_xlat16_2.x = u_xlat0.y * 0.150000006 + 0.850000024;
    u_xlat16_2.x = clamp(u_xlat16_2.x, 0.0, 1.0);
    u_xlat16_2.xyz = u_xlat16_2.xxx * _HeroEnvColor.xyz;
    u_xlat16_2.xyz = u_xlat16_2.xyz * u_xlat16_2.xyz;
    vs_TEXCOORD1.xyz = u_xlat16_2.xyz * vec3(vec3(_HeroEvnIntensity, _HeroEvnIntensity, _HeroEvnIntensity));
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[1].xyz * _MainLightDir.yyy;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[0].xyz * _MainLightDir.xxx + u_xlat1.xyz;
    u_xlat1.xyz = hlslcc_mtx4x4unity_MatrixV[2].xyz * _MainLightDir.zzz + u_xlat1.xyz;
    u_xlat16_2.x = dot(u_xlat0.xyz, u_xlat1.xyz);
    u_xlat16_2.x = clamp(u_xlat16_2.x, 0.0, 1.0);
    u_xlat9 = (-in_POSITION0.x) * _HightOffset.x + _HightOffset.y;
    u_xlat9 = clamp(u_xlat9, 0.0, 1.0);
    u_xlat16_5.x = u_xlat9 * u_xlat9;
    u_xlat16_8 = (-_HightOffset.w) + 1.0;
    u_xlat16_5.x = u_xlat16_5.x * u_xlat16_8 + _HightOffset.w;
    u_xlat16_5.x = clamp(u_xlat16_5.x, 0.0, 1.0);
    vs_TEXCOORD1.w = u_xlat16_5.x * u_xlat16_2.x;
    vs_TEXCOORD2.w = u_xlat16_5.x;
    vs_TEXCOORD2.xy = u_xlat0.xy;
    u_xlat16_2.x = u_xlat0.z;
    u_xlat16_2.x = clamp(u_xlat16_2.x, 0.0, 1.0);
    u_xlat16_2.x = (-u_xlat16_2.x) + 1.0;
    vs_TEXCOORD2.z = u_xlat16_2.x * u_xlat16_2.x;
    u_xlat16_2.x = log2(u_xlat16_2.x);
    u_xlat16_5.x = _RimColor.w + 0.00100000005;
    u_xlat16_5.x = u_xlat16_2.x * u_xlat16_5.x;
    u_xlat16_5.x = exp2(u_xlat16_5.x);
    u_xlat16_5.x = min(u_xlat16_5.x, 1.0);
    u_xlat16_5.xyz = u_xlat16_5.xxx * _RimColor.xyz;
    vs_TEXCOORD3.xyz = u_xlat16_5.xyz * u_xlat16_5.xyz;
    u_xlat16_5.x = _FresnelPow + 0.00100000005;
    u_xlat16_5.x = u_xlat16_2.x * u_xlat16_5.x;
    u_xlat16_5.x = exp2(u_xlat16_5.x);
    u_xlat16_5.x = min(u_xlat16_5.x, 1.0);
    vs_TEXCOORD5 = u_xlat16_5.xxxx * vec4(vec4(_FresnelIntension, _FresnelIntension, _FresnelIntension, _FresnelIntension));
    u_xlat16_5.x = _HurtColor.w + 0.00100000005;
    u_xlat16_2.x = u_xlat16_2.x * u_xlat16_5.x;
    u_xlat16_2.x = exp2(u_xlat16_2.x);
    u_xlat16_2.x = min(u_xlat16_2.x, 1.0);
    u_xlat16_2.xyz = u_xlat16_2.xxx * _HurtColor.xyz;
    vs_TEXCOORD6.xyz = u_xlat16_2.xyz * u_xlat16_2.xyz;
    u_xlat0.x = dot(in_NORMAL0.xyz, hlslcc_mtx4x4unity_WorldToObject[0].xyz);
    u_xlat0.y = dot(in_NORMAL0.xyz, hlslcc_mtx4x4unity_WorldToObject[1].xyz);
    u_xlat0.z = dot(in_NORMAL0.xyz, hlslcc_mtx4x4unity_WorldToObject[2].xyz);
    u_xlat9 = dot(u_xlat0.xyz, u_xlat0.xyz);
    u_xlat9 = inversesqrt(u_xlat9);
    vs_NORMAL0.xyz = vec3(u_xlat9) * u_xlat0.xyz;
    return;
}

#endif
#ifdef FRAGMENT
#version 300 es
#ifdef GL_EXT_shader_texture_lod
#extension GL_EXT_shader_texture_lod : enable
#endif

precision highp float;
precision highp int;
#define HLSLCC_ENABLE_UNIFORM_BUFFERS 1
#if HLSLCC_ENABLE_UNIFORM_BUFFERS
#define UNITY_UNIFORM
#else
#define UNITY_UNIFORM uniform
#endif
#define UNITY_SUPPORTS_UNIFORM_LOCATION 1
#if UNITY_SUPPORTS_UNIFORM_LOCATION
#define UNITY_LOCATION(x) layout(location = x)
#define UNITY_BINDING(x) layout(binding = x, std140)
#else
#define UNITY_LOCATION(x)
#define UNITY_BINDING(x) layout(std140)
#endif
uniform 	mediump vec4 g_ExposureScale;
uniform 	mediump vec4 hlslcc_mtx4x4g_ColorMatrix[4];
uniform 	vec4 _VLM_BoundingBoxMin;
uniform 	vec4 _VLM_InvGridSize;
uniform 	vec4 hlslcc_mtx4x4_VLM_WorldToLocal[4];
uniform 	vec4 hlslcc_mtx4x4_VLM_LocalToWorld[4];
uniform 	mediump vec3 _HeroMainLightColor;
uniform 	mediump vec3 _ConstCloudShadowColor;
uniform 	mediump float _EffectFactor;
uniform 	mediump float _EffectTexScale;
uniform 	mediump float _MulColor;
uniform 	mediump float _PlayerId;
UNITY_LOCATION(0) uniform mediump sampler2D _MainTex;
UNITY_LOCATION(1) uniform mediump sampler2D _EffectTex;
UNITY_LOCATION(2) uniform mediump sampler3D _VLM_Texture;
in mediump vec4 vs_TEXCOORD0;
in mediump vec4 vs_TEXCOORD1;
in mediump vec3 vs_TEXCOORD3;
in mediump vec3 vs_TEXCOORD6;
in highp vec3 vs_POSITIONWS0;
in highp vec3 vs_NORMAL0;
layout(location = 0) out mediump vec4 SV_Target0;
vec4 u_xlat0;
mediump vec4 u_xlat16_0;
bvec4 u_xlatb0;
mediump vec3 u_xlat16_1;
vec3 u_xlat2;
mediump vec3 u_xlat16_2;
vec3 u_xlat3;
mediump vec3 u_xlat16_3;
mediump vec4 u_xlat16_4;
mediump vec4 u_xlat16_5;
bool u_xlatb18;
void main()
{
    u_xlat16_0.xyz = texture(_MainTex, vs_TEXCOORD0.xy).xyz;
    u_xlat16_1.xyz = u_xlat16_0.xyz * vec3(0.305306017, 0.305306017, 0.305306017) + vec3(0.682171106, 0.682171106, 0.682171106);
    u_xlat16_1.xyz = u_xlat16_0.xyz * u_xlat16_1.xyz + vec3(0.0125228781, 0.0125228781, 0.0125228781);
    u_xlat16_1.xyz = u_xlat16_0.xyz * u_xlat16_1.xyz;
    u_xlat0.xyz = vs_NORMAL0.xyz * _VLM_InvGridSize.www + vs_POSITIONWS0.xyz;
    u_xlat2.xyz = u_xlat0.yyy * hlslcc_mtx4x4_VLM_WorldToLocal[1].xyz;
    u_xlat0.xyw = hlslcc_mtx4x4_VLM_WorldToLocal[0].xyz * u_xlat0.xxx + u_xlat2.xyz;
    u_xlat0.xyz = hlslcc_mtx4x4_VLM_WorldToLocal[2].xyz * u_xlat0.zzz + u_xlat0.xyw;
    u_xlat0.xyz = u_xlat0.xyz + hlslcc_mtx4x4_VLM_WorldToLocal[3].xyz;
    u_xlat0.xyz = u_xlat0.xyz + (-_VLM_BoundingBoxMin.xyz);
    u_xlat2.xy = u_xlat0.xy * _VLM_InvGridSize.xy;
    u_xlat3.x = dot(vs_NORMAL0.xyz, hlslcc_mtx4x4_VLM_LocalToWorld[0].xyz);
    u_xlat3.y = dot(vs_NORMAL0.xyz, hlslcc_mtx4x4_VLM_LocalToWorld[1].xyz);
    u_xlat3.z = dot(vs_NORMAL0.xyz, hlslcc_mtx4x4_VLM_LocalToWorld[2].xyz);
    u_xlat0.x = dot(u_xlat3.xyz, u_xlat3.xyz);
    u_xlat0.x = inversesqrt(u_xlat0.x);
    u_xlat0.xyw = u_xlat0.xxx * u_xlat3.xyz;
    u_xlat16_4.xyz = u_xlat0.xyw * u_xlat0.xyw;
    u_xlatb0.xyw = greaterThanEqual(u_xlat0.xyxw, vec4(0.0, 0.0, 0.0, 0.0)).xyw;
    u_xlat16_5.x = (u_xlatb0.x) ? float(0.166666672) : float(0.0);
    u_xlat16_5.y = (u_xlatb0.y) ? float(0.5) : float(0.333333343);
    u_xlat16_5.z = (u_xlatb0.w) ? float(0.833333373) : float(0.666666687);
    u_xlat2.z = u_xlat0.z * _VLM_InvGridSize.z + u_xlat16_5.x;
    u_xlat16_0.xyw = textureLod(_VLM_Texture, u_xlat2.xyz, 0.0).xyz;
    u_xlat2.z = u_xlat0.z * _VLM_InvGridSize.z + u_xlat16_5.y;
    u_xlat16_3.xyz = textureLod(_VLM_Texture, u_xlat2.xyz, 0.0).xyz;
    u_xlat16_5.xyw = u_xlat16_3.xyz * u_xlat16_4.yyy;
    u_xlat16_4.xyw = u_xlat16_4.xxx * u_xlat16_0.xyw + u_xlat16_5.xyw;
    u_xlat2.z = u_xlat0.z * _VLM_InvGridSize.z + u_xlat16_5.z;
    u_xlat16_0.xyz = textureLod(_VLM_Texture, u_xlat2.xyz, 0.0).xyz;
    u_xlat16_4.xyz = u_xlat16_4.zzz * u_xlat16_0.xyz + u_xlat16_4.xyw;
    u_xlat16_4.xyz = vs_TEXCOORD1.www * _HeroMainLightColor.xyz + u_xlat16_4.xyz;
    u_xlat16_1.xyz = u_xlat16_1.xyz * u_xlat16_4.xyz;
    u_xlat16_0.xyz = u_xlat16_1.xyz * vec3(_ConstCloudShadowColor.x, _ConstCloudShadowColor.y, _ConstCloudShadowColor.z);
    u_xlat16_1.xy = vs_TEXCOORD0.zw + vs_TEXCOORD0.zw;
    u_xlat16_2.xyz = texture(_EffectTex, u_xlat16_1.xy).xyz;
    u_xlat16_1.xyz = u_xlat16_4.xyz * u_xlat16_2.xyz;
    u_xlat16_1.xyz = u_xlat16_1.xyz * u_xlat16_2.xyz;
    u_xlat16_2.xyz = u_xlat16_1.xyz * vec3(vec3(_EffectTexScale, _EffectTexScale, _EffectTexScale)) + (-u_xlat16_0.xyz);
    u_xlat16_0.xyz = vec3(_EffectFactor) * u_xlat16_2.xyz + u_xlat16_0.xyz;
    u_xlat16_1.xyz = vs_TEXCOORD6.xyz;
    u_xlat16_1.xyz = clamp(u_xlat16_1.xyz, 0.0, 1.0);
    u_xlat16_0.xyz = u_xlat16_0.xyz * vec3(vec3(_MulColor, _MulColor, _MulColor)) + u_xlat16_1.xyz;
    u_xlat16_1.xyz = vs_TEXCOORD3.xyz;
    u_xlat16_1.xyz = clamp(u_xlat16_1.xyz, 0.0, 1.0);
    u_xlat16_0.xyz = u_xlat16_0.xyz + u_xlat16_1.xyz;
    u_xlatb18 = 0.0<hlslcc_mtx4x4g_ColorMatrix[3].w;
    if(u_xlatb18){
        u_xlat16_1.xyz = u_xlat16_0.xyz * vec3(0.5, 0.5, 0.5);
        u_xlatb18 = 1.0>=g_ExposureScale.w;
        SV_Target0.xyz = (bool(u_xlatb18)) ? u_xlat16_0.xyz : u_xlat16_1.xyz;
        SV_Target0.w = _PlayerId * _PlayerId;
    } else {
        u_xlat16_1.xyz = u_xlat16_0.xyz * vec3(0.532999992, 0.532999992, 0.532999992) + vec3(0.150999993, 0.150999993, 0.150999993);
        u_xlat16_1.xyz = u_xlat16_0.xyz * u_xlat16_1.xyz;
        u_xlat16_4.xyz = u_xlat16_0.xyz * vec3(0.526000023, 0.526000023, 0.526000023) + vec3(0.200000003, 0.200000003, 0.200000003);
        u_xlat16_4.xyz = u_xlat16_0.xyz * u_xlat16_4.xyz + vec3(0.0270000007, 0.0270000007, 0.0270000007);
        SV_Target0.xyz = u_xlat16_1.xyz / u_xlat16_4.xyz;
        SV_Target0.w = _PlayerId;
    }
    return;
}

#endif
