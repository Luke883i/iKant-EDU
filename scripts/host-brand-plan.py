"""Ordered, read-only presentation alternatives. No auto retry after a deny.
Capabilities are Host observations; no inference from the existence of files.
"""
import importlib.util,pathlib,json
_spec=importlib.util.spec_from_file_location('brand',pathlib.Path(__file__).with_name('host-brand-transport.py')); brand=importlib.util.module_from_spec(_spec); _spec.loader.exec_module(brand)
ORDER=('native_bytes','local_file','derived_png_34','inline_contour_512','inline_geometry_34','pinned_public_url','html_data_uri')
METHODS=dict(zip(ORDER,('NATIVE_BYTES','LOCAL_FILE','DERIVED_PNG_34','INLINE_CONTOUR_512','INLINE_GEOMETRY_34','PINNED_PUBLIC_URL','HTML_DATA_URI')))

def plan(role,*,head,trusted_head,admitted_a=False,local_bytes=None,capabilities=(),denied=(),public_fetch_allowed=False,metadata=None,surface=None,configuration=None,adapters=None,observations=(),allow_preview=False,allow_geometry=False,idle_identity=False):
    if type(idle_identity) is not bool or idle_identity and (role!='voice' or admitted_a is not False): raise ValueError('IDLE_IDENTITY_INVALID')
    if type(capabilities) not in (list,tuple,set,frozenset) or type(denied) not in (list,tuple,set,frozenset): raise ValueError('CAPABILITY_INVALID')
    if idle_identity: capabilities=tuple(c for c in capabilities if c=='pinned_public_url')
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    scoped=any(x is not None for x in (surface,configuration,adapters)) or bool(observations)
    def token(x): return type(x) is str and bool(x.strip()) and len(x)<=256
    if scoped and (not token(surface) or not token(configuration) or type(adapters) is not dict or any(c not in ORDER or not token(a) for c,a in adapters.items()) or type(observations) not in (list,tuple)):
        raise ValueError('SURFACE_CONTEXT_INVALID')
    digest=brand.SPECS[role][2]
    blocked=set()
    global_denial='all' in denied
    if scoped:
        blocked.update(adapters[c] for c in denied if c in adapters)
        # An observation is supplied by the Host, not authenticated by this helper.
        # Scope by actual adapter, not by file source, transformation or frame count.
        for o in observations:
            if type(o) is not dict or set(o)!={'role','head','sha256','surface','configuration','adapter','frame','outcome'} or not all(token(v) for v in o.values()) or o['role'] not in brand.SPECS or o['outcome'] not in ('MISSING','DENIED','DENIED_ALL','UNKNOWN','VISIBLE'):
                raise ValueError('RENDER_OBSERVATION_INVALID')
            same_surface=(o['head'],o['surface'],o['configuration'])==(head,surface,configuration)
            if same_surface and o['outcome']=='DENIED_ALL': global_denial=True
            if same_surface and (o['role'],o['sha256'])==(role,digest) and o['outcome'] in ('MISSING','DENIED'):
                blocked.add(o['adapter'])
    def annotate(result,cap=None):
        if not scoped: return dict(result,plan_scope='UNSCOPED_PLAN_ONLY')
        return dict(result,plan_scope='SURFACE_SCOPED_PLAN_ONLY',surface=surface,configuration=configuration,adapter=adapters.get(cap),presentation=('SEPARATE_PREVIEW' if cap=='html_data_uri' else 'INLINE_CANDIDATE' if cap else 'NONE'),attempted=False,native_visibility='NOT_ATTESTED',refuted_adapters=sorted(blocked))
    if global_denial:
        return annotate({'role':role,'method':'OMIT','reason':'PLATFORM_DENIED','authority':0,'native_visibility':'NOT_ATTESTED'})
    # Validate role and supplied bytes before any capability choice, including preview.
    initial=brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes,idle_identity=idle_identity)
    if initial['reason'] in ('NO_ADMITTED_A','ASSET_BYTES_INVALID'): return annotate(initial)
    for cap in ORDER:
        if cap not in capabilities or cap in denied: continue
        if scoped and (cap not in adapters or adapters[cap] in blocked or (cap=='html_data_uri' and allow_preview is not True)): continue
        if cap=='inline_contour_512':
            if not scoped or allow_geometry is not True or type(local_bytes) is not bytes: continue
            return annotate(prepare_contour(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes),cap)
        if cap=='inline_geometry_34':
            if not scoped or allow_geometry is not True or type(local_bytes) is not bytes: continue
            return annotate(prepare_geometry(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes),cap)
        result=brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes,capabilities=[cap],public_fetch_allowed=public_fetch_allowed,metadata=metadata,idle_identity=idle_identity)
        if result['method']!='OMIT': return annotate(result,cap)
    return annotate(initial)


# This is a separate, explicitly requested diagnostic, never an inline route.
# No UI capability or human witness can be inferred from this pure preparation.
def prepare_diagnostic(*,head,trusted_head,assets,explicit=False,adapter_available=False,denied=False):
    if not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    if explicit is not True or adapter_available is not True or denied is not False:
        raise ValueError('DIAGNOSTIC_NOT_AUTHORIZED_OR_AVAILABLE')
    if type(assets) is not dict or set(assets)!=set(brand.SPECS):
        raise ValueError('DIAGNOSTIC_ASSET_SET_INVALID')
    if any(type(assets[role]) is not bytes or not brand.checked(role,assets[role]) for role in brand.SPECS):
        raise ValueError('ASSET_BYTES_INVALID')
    items=tuple((role, 'image/png', brand.SPECS[role][2], assets[role]) for role in ('logo','voice'))
    return dict(head=head,authority=0,adapter='USER_VISIBLE_PYTHON_IMAGE_OUTPUT',
                presentation='SEPARATE_DIAGNOSTIC',attempted=False,
                native_visibility='NOT_ATTESTED',items=items)


def emit_diagnostic(*,head,trusted_head,assets,emit,explicit=False,adapter_available=False,denied=False):
    """Host callback boundary. A return is not a display witness. No retry on uncertainty."""
    if not callable(emit): raise ValueError('DIAGNOSTIC_EMITTER_INVALID')
    prepared=prepare_diagnostic(head=head,trusted_head=trusted_head,assets=assets,explicit=explicit,adapter_available=adapter_available,denied=denied)
    results=[]
    uncertain=False
    for role,mime,digest,raw in prepared['items']:
        if uncertain:
            outcome='NOT_ATTEMPTED'
        else:
            try:
                acknowledged=emit(role,mime,digest,raw)
                outcome='CALL_RETURNED' if acknowledged is True else 'CALL_UNCERTAIN'
            except Exception:
                outcome='CALL_UNCERTAIN'
            uncertain=outcome=='CALL_UNCERTAIN'
        results.append((role,mime,digest,outcome))
    return dict(head=head,authority=0,adapter=prepared['adapter'],presentation=prepared['presentation'],
                native_visibility='NOT_ATTESTED',user_visibility='NOT_ATTESTED',
                disposition='RECONCILE' if uncertain else 'CALLS_RETURNED',results=tuple(results))


# Compact, source-derived geometry, never a native display receipt. Generated from
# canonical PNGs: LANCZOS aspect-fit 34, composite on white, grayscale round to 17.
# No new runtime dependency: the pinned geometry is data, not executable markup.
GEOMETRY_ENCODING="GRAY16_WHITE_34/1"
_GEOMETRY_ROWS={
    'logo':(
        'fffffffffffd9531111359dfffffffffff',
        'fffffffffb51135788753115cfffffffff',
        'fffffffd5138dffffffffd8215dfffffff',
        'ffffffa12affffffffffffff922bffffff',
        'fffff816effffffffffffffffe519fffff',
        'ffff918fffddfffffffffffffff719ffff',
        'fffb17ffe6115effffffffe7349f71cfff',
        'ffe25fff711117ffffffff611118f42eff',
        'ff62efff411113fffffffd111212fd17ff',
        'fd19ffff512214fffffffc111112ef81df',
        'f72fffffc2112bffffffff312215ffe28f',
        'e27ffffffc761bfffffff912113dfff62f',
        'b1cfffffffff62efffff918ea28ffffb1c',
        '82efffffffffe25ffff918fff54ffffe18',
        '44fffffffffffc188b918ffffa2effff35',
        '35ffffffffffff611118fffffd1cffff54',
        '26fffffffffffe31221cffffff38ffff63',
        '26fffffffffffd111219ffffff64ffff63',
        '35ffffffffffc411111dffffffb1efff53',
        '44fffffffff81592119fffffff8128ff35',
        '72fffd659c419ff91cfffffffc1111cf28',
        'b1cfd211115dfff83ffffffffa1221ac1c',
        'e27f912212effff55ffffffffd1111e72f',
        'f72f912112effff37fffffffffb44bf28f',
        'fd19e21116fffff29fffffffffffff81df',
        'ff62ec547effffc1cffffffffffffd17ff',
        'ffe25fffffffe6117ffffffffffff43eff',
        'fffb18ffffffa1111cffffffffff71cfff',
        'ffff918fffff81221bfffffffff71affff',
        'fffff816efffc2113efffffffe519fffff',
        'ffffffa13bfffc67dfffffffa21affffff',
        'fffffffd414aeffffffffea415dfffffff',
        'fffffffffb412479aa974114bfffffffff',
        'fffffffffffc7411111148cfffffffffff',
    ),
    'voice':(
        'fffffffffffffc976679cfffffffffffff',
        'ffffffffffd7558abb97548effffffffff',
        'ffffffffe749efda99befd738fffffffff',
        'fffffffa48ffa78bcca76dfd54dfffffff',
        'ffffff84dfe7aeeeeeeed6bff92cffffff',
        'fffff75ffd6cdddeeeeedd5fffb2cfffff',
        'ffff95fff6cbabbaceefed99fffb3dffff',
        'fffb4fffa8bcec6547bddc569fff94ffff',
        'ffe3dff857dfc46cc95677689afff68fff',
        'ff79ffb9fade66b9cdecbcf7a7fffe3dff',
        'fc4fff789bee97babdcffffb87ffff95ff',
        'f6aff97ab98ae79bbdcefeea677bffe3df',
        'e4efa8ffefdce6abbeddddda6ff6cff77f',
        'a7ff6ddadbbd74c9ceeeedea47cd7ffc4f',
        '6aff5caca764668beddeedda5c7c7ffe4d',
        '5cff868d9cc5bc6df90dfb07aea98fff5b',
        '4dfff837dd7389aaec9eed995ba4dfff6a',
        '4dffffe543486a8adefeeef9667dffff69',
        '4dfffffed729b959bdedcde7efffffff6a',
        '5bffffb4698235b98decbdd6ffffffff5c',
        '78ffff599573766a9defff9afffffffe4e',
        'b5fffe5b64319c4448aaa85ffffffffb5f',
        'f3cffd3452a8367da65429fffffffff5af',
        'f86fffac62a9a735bcb9488cffffffd3ef',
        'fe2cfff6258248c47bbb45b5ffffff59ff',
        'ffa3ffa1959331773aba3077fffffa4fff',
        'fff57ffa54a731669fdfe466ffffd3dfff',
        'fffe3ac479889576bfaefe73affe3affff',
        'ffffe32bc94236a95bcba87547d49fffff',
        'fffffe47b4343148a4d89b34951affffff',
        'ffffffe62454347486ceffb363bfffffff',
        'ffffffff9234436577bba6526effffffff',
        'fffffffffe8322205637646cffffffffff',
        'ffffffffffffb8533457aeffffffffffff',
    ),
}
_GEOMETRY_DIGESTS={'logo': '1698a95188d1eb3a0ff17bae447f4326ea6a76a0ab95fa2f3c663ed8da04e267', 'voice': '74d76a6492bfabdc7001a28009883fd8af655ac38843b18b68f0f5e776c7a780'}


def prepare_geometry(role,*,head,trusted_head,admitted_a=False,local_bytes=None):
    """Validated 34px visual derivative, not original PNG bytes or a render receipt."""
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    if role=='voice' and admitted_a is not True: raise ValueError('NO_ADMITTED_A')
    if type(local_bytes) is not bytes or not brand.checked(role,local_bytes): raise ValueError('ASSET_BYTES_INVALID')
    rows=_GEOMETRY_ROWS[role]; source=brand.SPECS[role][2]
    if type(rows) is not tuple or len(rows)!=34 or any(type(r) is not str or len(r)!=34 or any(c not in '0123456789abcdef' for c in r) for r in rows):
        raise ValueError('GEOMETRY_INVALID')
    digest=brand.hashlib.sha256((GEOMETRY_ENCODING+'\n'+role+'\n'+source+'\n'+'\n'.join(rows)).encode('ascii')).hexdigest()
    if digest!=_GEOMETRY_DIGESTS[role]: raise ValueError('GEOMETRY_INVALID')
    return dict(role=role,head=head,method='INLINE_GEOMETRY_34',authority=0,display_px=34,effect='DISPLAY_ONLY',
                sha256=source,geometry_sha256=digest,geometry_encoding=GEOMETRY_ENCODING,geometry_rows=rows,
                assurance='VERIFIED_SOURCE_QUANTIZED_GEOMETRY',native_visibility='NOT_ATTESTED',attempted=False)


# Refinement III: accepted display-only derivative, not a native receipt.
# Compact source-bound data and decoder are kept in this existing handoff owner.
CONTOUR_ENCODING="CONTOUR512_CUBIC_ALPHA_LZ/1"
_CONTOUR_PINS={'logo': '11736076785ef7fac91179488d9eef6b45746f4110a187fffab66f539ece6ba3', 'voice': 'e8d0fad8f7747f66546265b2b4e9bd1d3df24f2892d963363855f1175dc53eb8'}
_CONTOUR_DECODER_SHA256='a8df60cdeb2fb62a7cfabcf8fe144bc06479c933095a8694944185a9d0db7106'
_CONTOUR_DATA_JSON=(
    '{"logo":{"role":"logo","source_sha256":"8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f","encod'
    'ing":"CONTOUR512_CUBIC_ALPHA_LZ/1","grid":512,"layers":[[91380,"k_7_pPz_r_r_w3X_1W7_5eW_6-F_8dv_-dG__cd__r9__bd_'
    '-7F_96q_7Z-_35Wx7_zg1_xYp_t4Z_ogJ_jYB_coB_ZYF_VwN_TIV_QIh_LI9_JJN_Gpk_DqL_CKo_BLD_ArZ_AT3_Asn_CNV_Et__GuX_Iur_LO'
    '__NHL_PPX_S_n_Yv3_cP8.jPn_c_n_X_f_S_P_OO3_Lej_JOP_HF3_EtN_Dsy_DMZ_DD__DLk_EK9_FKl_GKT_Ipz_MhR_QY5_UIp8f_Ygd_boY_'
    'hIW_koZ_nQd_qYl_swt_vY5_xpF_z5U_15l_356_5aN_66n_76__87p_9EF_80Z_8cv_7dL_5dv_3-C_1-X_zesxZ_tHP_oPf.dXJ6t7-5S5p_ge'
    'a1oyY_gExq8D5x7g5u4y34_kDt_rqx9G985c_ykdUzL122X3s4o6A8P7Q_1tk8C6q7c_5U_1_zwxGz6I_xq3W_z6k5P_0yH1_1ozz_wxd_u5b_tB'
    'd_rJl100I1-3y_pyha_iLf_f7ZzByL_Yin3e6o5P_aKB2e1n_Xhd_VpY_TJZ_RJi0G14_PaD4s7a7x7Q9g9A5a_a7j5B1A_aML_R8403yA_NsuxR'
    'xzzq153T4M_Jtz7U7Q9-_P9_847C5K332i4a_asg6T6Y8Mh_cN92uxSyR0m_Xut5j5e8s_b_L"]],"geometry_sha256":"11736076785ef7fa'
    'c91179488d9eef6b45746f4110a187fffab66f539ece6ba3","curve_profile":"LOGO_RING1_CORE1.5_COS0.7"},"voice":{"role":"'
    'voice","source_sha256":"2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245","encoding":"CONTOUR512'
    '_CUBIC_ALPHA_LZ/1","grid":512,"layers":[[10058,"hf__nH5_rvr_u3d_xXP_1uv_3ud_6d__9dR_-k0__MU__L9_-jW_97D_7qY_4pz_'
    '1xW_zhD_vAn_qwV_lQH_fgD_agH_X4N_T4Z_Rgj_OI1_JRZ_HBt_E6G_CKv_A7M_Abc_AD2_AEU_A9B_Ctk_Ed9_Imo_NHL_QPd_TXr_X_5_dv_.'
    'x-0_tGW_tlx2h_qNb_n1UX8F7m7F_tcj_uEK_wMP_ykL8c786H_2bc262B1Kx7y8zB_w6N0q_uxy_sJh1i_pw_yb_mYt_kgn_iYj_eIj_bQn_XQ1'
    '_UhD_ShR_RBh_QJxxyx5_L6Y3T_J6t_Ia814_HjW4s5-_Kb9_M0D708p97_TUn9G3q_Skn_Qcf_OMbyp_LU2_KtK3w66528j_QNa_NNzzQ4j609j'
    '_LWl_IeK_GNv_EdU_DU7_Ckk_CUM_Cjj_Eaz_GiR_H6B_Kpm_M5U_QI__TAw_Wwj_awa_foX_kwa_ooj_sYw_uY7_x5R_2B0_3qI_56n_7rN_8Tf'
    '_8j6_8kU_8Ut_7s__59i_4N6_1-S.p5v_pZczU_l5E_iw6_fo3_cY6_aY9_WJOC_Yw-_co0_fgy_i40_mY-_oxN_p5c4l.mZs_kJo_eZT_bZP7l_'
    'fRI9D5W8Kp9d61d3D0z5W8s664I.UxWMP7-b.UZZWg.UKZ1sS2h4u5v9T7l_Zxq_Xpxzm_VCI.vCg_uqP1nyZ0TW5Z7w7Y5j.OKb3A5Q8ai082v1'
    'Y.oKzyl_kyx_kCh_iiP5Y6z6tze1P0Yyc_j6L98_oaL8Ci03NzF557p7vs5gs5K_sakxz.qiEQt.qyGPe.PiYBt.NDI3gqP1RX5x1vzhzmQ7D7j_'
    'Pat_Rqw_Ua5_Wa58A5S3Y5d4NNC120ezFz8_Qi9xR.WasB51.yzK_wK97o0X0b396O7p9H574l1R1r.dTIIj.ezN4X3q.dDJVo.RjP1T50.eLUO5'
    'W.lUPxr3D02O4a6O43xw_gj21J5q7F7J_kje393D5Q6X3t5Z3q5Z4i_nD4F3NL3R.QjTKl.SL4ylz40x27406nf12205E567P516r5St1b.drZJ5'
    'Uf.ujq3A4y7m7u3uIj1O0aK.dTcDq.pDfW5W7o.R7qC2l419c57iF1L0ZG.jD65W5w321Ky_zj1b3p5C56.sLn2kk.aMG_Z700RkJMyg5W6x1td7'
    'O7z_a7_3L.p790YzU2-6Ku133t636V.lT0_lbkB_lDz.wznWn.yLxDr.sMA2g4X.Xj61w5Vn.XsD1R6u3eli3M.XD_3fh.YcT0Z8f.nUaylyjPs_'
    'ocVn.kMj2Hcl4H.pUhI4a.q0q3ek.oMq_lUr0Ud_mcn_oclg.qcy3Ck.YNMLH_X8xp_X9E.pk-1v6mh3L.UNV1v3g6S.i1h_gNh_d9dQ5z98_d1R'
    '_f9U_jFf.WNd0YBd6xv.cmr3A_cN84Y_X1m1t0X3D7Oo_c1x.rV83BA_odpAe_rlx.jVv_glt_klrv.jV2xr7l_ktz.i223AI2E1Q2F131k38jK1'
    '13t2U6X7r4iS1SxG3W4y7g_lWD_nuQ_qeoa0Wym_k2w3e2G_jGR0Q0YN68_imm5l.guW3C3p.pWj0P0zD8T.hmuWg.i3hD_inG_iOy5C_i_Y5c.e'
    'm5zc6R.fu-0V6vo.jvcRd853B5R8C8i535Un_q_R_n_S_l_V.gPtC4W_fvEj4n_gXs.p3K0x1z02at"],[15994,"hv9_m34_rnq_unc_xXO_1ut'
    '_6V__9VR_-cz_-8U__D__-TW_9zG_7ia_5qB_3ho_zhF_vAp_pgS_lAI_fgF_agJ_VAX_Rok_Owz_MJE_JxW_Fx9_ECU_CSx_Arc_AD6_AEN_BE_'
    '_C1j_GWR_Imn_LvA_Qfc_Tnq_V_y_a38_fX_.x-1_tGY_tdx2jz2_ndUX_qNO6M_tMj_t8Jlv9g_yML8d79_1zt_2Ld3a_1zE0syZzayF_w6T_wC'
    'By0_sJj_rhT_ppAx-xG_kgp_hok_egk_bQp_Xg1_UpE_R5a0i_QJzxWzL_MCY3T_J6vyz15_HrW5J5h_Kj8_M0C8v7t_RMU8S_U0s4IE_Sko_Qcg'
    '_OMczi11_Lk2_K9K3R6d6y8E_QNYt_NVzzti6Y7u6v_LWm_IOK_Flo_DtK1j_Ckq_CMK_Cjh_ESz_F6Y_HqB_Lhe_QI9_TAv_VAo_YYd_aYa_f4V'
    '_lAZ_pAj_rgs_ug6_yJR_2J0_5ie_7rK_8bf_8z-_80U_8cv_70__6Fj_4d6_2OS.n59_l5-xK_fZkyE_ZRaxQIk2j7_Pxw_Upayy_SJ3O5M7b_W'
    'xG_Yw9_cA0_gAx_iwz_lQ5_nRB9L_qJc_qJs1d.oR45x5R250vzWxF00_nBV5f4l2x1z_kxvFa9_.WhhK5Y.SL6xr0Wy51J315R7888PyH_NrIzo'
    '_Lji0L2h1x203Y4W6K7i6r_Ois_Rqv_Uy4957j3eyLyj_R6gyExr0cI4v6K7ho4l_SiU5V325P_Vpv_Yho_cBoo_Z5x_YKBF1d_W6f56rjm6A_Y6'
    '81608yN_RrQzk132y4m6Y6U50430W1q4z8D6U4_5C2W2S.uyz_uaUJ_taExd376z8u_vSR_vSo.mdF_htF_ftC_fsgni_gM9_iND96_h0_2E_gsU'
    '_esG_dD23y3L5hz4X43_cz41kr4Y1w11H_erK_eyd2h_bp_4a7n_fJ6_j6J_l6L_oKK_qiB7x5__sim_qa06x3qpf5T4t_scG20_rEq_ps-1X.jy'
    't3f1n_hKK_ex9_cZ9_eyQu39m5551-G_jqv.bDcL2m5Xo3D7940_c6f3C_aaGd_dic_djGyy1wn.fCMK3gm.xT303_ubu2F5M8f7t5A3p1Z0Z4lv'
    '6R6q5R4Z2d1ozXyF092l4T_wyz7q7v63_0bR3y1C.W7K6O5uVxYyK53.aLXXm.XsWzd0ve8o8D78363AzzzbzFI6k509g6X5e_bD83s1f1szK.jL'
    '46o32zXzg0D3v7U.qr66r42361myjzk167X.dL03D3q.X8D1U1r3f6O6z3r.d8W1Qk5ag.fkgxhk5a62.n0k7H2lxQxM1z4j6y.Y1P1T1t_Xsv62'
    '2w4N.d89H4a.jth_g1j_dFdzbV8j2kzZW_j9dh.NFPJ5U.gfu1xH_fnG2G_VmZ_TWO_TVs_TdRk6R5C_c9x_c-t_gO8.b2s4a_b12_VVe0XL2w_T'
    '-M_aen4_.rGPK_q921s_oVq2JW_qts7R.jF4_gN35SxpH_kNr_mFmh2S4H.lVxk1Ta.fl11u5Y.injI_h2z_e2m_e2U5Q7g_lGB_n2P_quqSz6_n'
    'mr_kmz2d1J_iWM0y3L_knIm9V_om-j8s_rPTS1Rxr_mPW.PWO3g5yg.PnD_NGx83h099oujb.a3W2h6m7o7RhSzZ0411.bnb1Oe5d.kPs1w_lvk9'
    'd"],[19314,"jH8_mn3_o3x_tvg_ynE_3mc_5uE_7lt_9tD_-Uz_-0W_-rx_9rG_7ib_4Bv_zRE_wgz_t4k_pQT_jgI_d4H_bAJ_YIP_Swg_Ng8_'
    'Iph_GZ4_EiO_Cax_Arf_AMM_BM9_Cda_Dlt_G2V_J-x_MfD_RXg_WPy_bX7_fX9.yO11T_s-Y_tVx2kz1_nVVP_p9O7E_tMh_t8H_v8M94_zkE6o'
    '6m5O_2LY_1zG0Ny3y8yF_wyT_v6ByX_sBj_rZU_ppBxDxG_hol_egl_bAr_YYz_UxE_R5a0j_QRz_OZ8zn1B_L6m_KCvyW17245J5h_Kr8_M0B9q'
    '7t9870_VEs3rNJ_Skp_QMg_OMdzi0l1h_K9N4r5d7q_RFU_Nlzzp3N6Y8o5X6_52B4a544H_Lmn1v_IOL_E1f_DE8_Ccm_CEK_Cbh_EKy_GaP_Kh'
    'k_PZB_Swv_VIm_YAd_aYZ_f4U_kgY_pAi_to0_yBP_2Jz_5qf_77M_8z0_88Y_79A_6Nj_4d7_2OT.R6G2l_R5v6i8W_XpB_Zo5_cYz_ggw_jAz_'
    'lQ4_nZB7S8S6B3y1cyQymzf_jp6_fBmxI_axe_X5g_Vhox0J3A.RkDxr0Vz11n_Nbf5N_P7CyMxb1h3t4jSxjzu_JbK5O9Q6r_Oar_Qar_VC48-6'
    'qcxszA_Rihxozfzj3C4v6l8c5F_SiS_Tp87g9y_Zpl_c5oaxvxzx51e_XKf5a5Vm5e4n_ZC91ex0yJ_SjQz-yv2x4I8O6uW1Q1o405W6u6U653O1'
    'e1ZzeT5a.wj_z7zZ2E_uLf417l6w555A3pzN5b6s5w402-1K1PxKz_P_uSd_tSG_rp23fk6z8t_vSO_vif_vK0u8D8l9J6d_0jc_zzvzN.mdG_ht'
    'H_flD2m_fcm3C_cUN_cb6_brk_ejK_eqc2F_bh_Wq7n96_jqH_l6L_oKJ_qiA7R67_syh_s66_scP_rUp_p0_06.bDey6_ay_3W2Ay04zl5F6w61'
    '4jm3gxd3g0X5s_dqc_drG.Yce_WcdHkz12CV9L7q7m7D3Zzyy-xv4w436t7N9G595k3w1f0h.i747F341Mz6zH2z5f5b.q746o340Ryl0h4K7U.X'
    'sF002H4Z6P525B3N.eM-_bc0_ZUo86h10h5Z6q6y4jlj2k0S1v2ml_eMk.nEk6u6M1uyoxLF61.NFR1u5K_OEtdun083VGi6w.adW_XlN_Xkxc_a'
    'c_.Z1N4U1r1v3x56.jlj_ftj_cFc2m_b1G_idY987K4GM.gfv1xH_fXG2k_Vmb_TGP_TdP_V1KhzF5B_dFx_dGs_gW8_gvs.buq4Y_bt4_VVf0Z2'
    'u_UGG4k_bGq.rGa1s_q12_oFq2J4a_q9s60.j94_hl5_fF3Hc2lr_j9q_mNl3wU.i3jEH_h20z2_eum_euW5O78_lGA7t-F_qOi6cSzdzC_mOuyr'
    'D_jmd_h-M3p_kO_579VX_om29q_rfUF1Qyl_mfX_kfc.P_D1T_M-x_PGi7H5YXko1x3O525g7LDb.cne1T1R0O4y8c8o5D20.cna6p4Z0R1S0f2x'
    '57.j_uCQ_lfj9b5z53U1y"],[58880,"jH6_ofx_tff_xvI_2Om_5uB_8db_-Mu_-j__-Lc_9rN_76m_6KL_35x_z5M_u4s_swh_pAU_kgL_egI_'
    'YwP_TAh_QAv_Ng9_I5h_F6A_EKY_B6__Azk_Aj8_AsW_BEv_B9M_ENz_Hub_MnD_Rnf_Wfx_aH4_cf6_fH8.yO31S_suY_tFx3C_qth_nFWH5V_p'
    'tN7F_sct_tsIj9_9c_zUD7i6J5L_17W2c0My3zaxo_waP1l_uh1_rxj_rBT_phCxh_l4v_hon_ewn_bQs_Yg0_VBF_R5d_QZ0_Oh90F0J_MKm_KS'
    'vyW1h_IDa5m648s_Mz_-I_RUS8w_VEq4nUF_Skr_P8ixL0b1a_Ls8_LNT5E5451_Q1S5Yo_N9xyz3o_OmN_Rlo4i_RmE2u_N-Z_Lmp00_ION_Eth'
    '_DlN_Ccx_B0I_B7z_CTa_ECv_GyI_KZj_PBB_Roz_VAk_aYX_foS_h4T_lQX_qYk_ug3_yxT_2p2_5qc_77G_9Dz_9Ea_8FE_5tt_2WU.R8Fymz6'
    'z3x60by8x61_4u7484_OKp_Qip_Uy17p5zyG_Qyj_OyhziA_NyP7C6q6Q4K8L2E3X5O_TZa_VhK_YY8_bgz_eIv_hAu_j4z_mw89m_qJW5m_qJ00'
    'g0d_miB_kh__fpuyG_bpv0AyS0H_Xaap6R674s2012ywzF_RrTzl2S3v5A7Pd0O405V6Q6x545e4N1e11.w0ByH0U1L_t7f6m6s6S605B3r14u6K'
    '3Y1M0UzAz-C_uKs_tyU_s6Ex64W6S8P7W67_vyf_vix9A8l9K6f_0zd_z7xzN.m1I_htJ_fVD2k_fEi_cMQ_cD0_bbk_eLM39_eSY_bR_4Z6s8E8'
    'k_iyD_l6J_oaH_qh-7R7Y_tCf_tK8_s0B_scU_rcq_qE_0C.bTf02y36h_aiz2A_YqU_Z6E5x_dqY4l_dzI.Xkhxp0V0S1o_VT86A7w7o7i4x2F1'
    'OyjxV_Vjf_Xjb8H9I6d5J_bEN0kys.M7t_Mzc2Z5C.iz26q4W0R0Y0f3t58.qz26N351Mze0g3r58.X8G020v3f7i6y5B2x.eNA_bs4_ZEq3g847'
    'em_eUh4l_ek8.nEj8CWyLxLa7t.NFT1wI4R_Ncx6J_REv_Tk9z-_PlJ.alZ_X9S1O_XUx4at_as9_a1U.ilk_elk_b9dA_btEl_elN_hVU9B_lFT'
    '5Z3S0d.gfy022l_fHG2l_WOfz8_SWz_P_G0W_Muz3g_O2h_SuN_TFT4Z_VVI6v3pzhT5b_dNv_dWs_gO44__g_sU.bmm_bl5_VFh1w_UmL_bGn.t'
    'nR1R0o5x2jlo5V_qWW_ql42J_ntq3Bc6S_r9v_reY4I_wm92S.kN6_ht7_fF51O3aq_jFp_l9j5Z_mV0G.i3lEA_hu2A_eem_eeW6E7F_k1-7s_o'
    'uT_q-o5C0-Hq0yze_muv_km42u5Y_nm07L9r_rnR4G1W1Q_onW_mPaxu.cng0Z0y1K3d5S7j6v6W5-3q13.cfY6O381r1R1X2v5B.jvv1w39_mfd'
    '8F7R2v04"],[14917,"h36_mf0_pvs_sfj_xvH_2Ok_5mD_8dZ_-Mp_-b__-Lh_9rP_7qk_6KN_3xx_zxM_vgv_rod_owU_kYL_egJ_bgM_ZAP_T'
    'Ai_OY6_JZd_Gh6_EyQ_Dqg_CDB_A7k_A0W_BEq_B9J_EVz_Hua_MvD_Rne_W3x_bX5.x-4D_smZ_s1s0U_pdd_nFXAO5W_ptM6p_scr_t0Et9F_x'
    'kI9Y796i4x_1zU2e0qy3y9zAB_waR1G_uJz_rpk_rBU_pZDx-_lov_hoo_eYo_aIv_Wg9_UpI_R5e_Qh0_Oh-0F0m_MSm_KawyV_ILP3v4m_Jbx9'
    'm_ND_9N_RkS8T_VUq4L3L02_Sks_PUhxq1X_Ls9_LVT5E5a51_QlS7Lh2S_N9yzP3o_OmM_QN17cqp_R2D12_OGa_LupE1u_G2A_EFY_CUx_B0Y_'
    'BsE_Bzv_CTW_Da6_Eim_Hh9_LpX_Qw2_Uwk_aYW_dQS_gIR_igS_lgW_qgk_ug2_w5E_zhX_3h9_5SU_66v_8jU_9T4_9Md_8FG_51t_4GD_1ub.'
    'RsHzfy__NT2zdyB_JLd25365q81_OKo_QKmWykzE2J326-_QJ95a3r54274U_SRk8V_VxI_Yg6_bQy_eIu_hgu_kIy_nA8_o5I8x_qxm1h0-0A_m'
    'iC_kaA_ghz_eZu_cBvzGySzr_XiYi6Sh664q2bzrzk_VDW_SLTyP1d6cs2G365w6t9E6c3U15zK.wkDyFzW2i_tzf6J7I6v605e3r2y5v331L0Uz'
    'AziC_uCs_tqX_syGx63f406T8P_viM_v6d_vqx8i9D9K_07M_07f_0Dx0G0d.l9K_iNLxpy91s0axJ_Y0q4Y8B9P_cD9281J3e0Wya_aLF_aSz28'
    '_YyY2l_aKB6Q426r8-9f_i6D_l6I_oKG_qh88t6d5m_tS__s8B_skW_q80_ptD0d.dyU_bKB_diVg.eKc2l3o.Saq0Xo.Vi0X01_Saq8N.bzf_eL'
    'K3g_bjda.YchzgxLyc1J_VL44Q28_XTa8H9l645k3y1ezN.jL05T360w0Y073v6W.rD05R3e0x0Z084K56.XkN8C5T4X2j1ry-z-10155F61.YMG'
    '0az23d7E51633r.dscy5S.e0k1p1S.M1VCH_MlB5n6H7p_RUu_UE9U_PlK.alb_XtS2J_XMvc51_a09_a9U.jnx1w3f_l3dz8_inn1v_hm21t_ee'
    'o3D3Y4v6m88_j99_fl7zc_eNl_cNf1Q_bdG4a_elM_hVT_llT4o088j4P2TyN8J_oOO_ret3o0h1t38PzA1Va6y8T_r3T3M0AN03Cd6Qc_oPYMh6'
    '012.g3xzgA_e_G2I_WWh02_TGw_QPH0Y_Mu03C8Z_SmM_S9T41907p4HzG5b_b9p8p_dWqw_ge34j_hHs.tXT1u_re_6-3D_qOW_qd4_ntr2j4a_'
    'ptk_sFv_rud_wu92T.bWmk_bd6_VFi1x_U2K.VuGPf.l22_n-xylzk.Y3m_Wfjxm_RvRy5_Sm66SPrhFo436v4l6x3p554j5f3q616U.c3gzC0y1'
    'L335S6q8l6V5g3s1a.cvW5V3e1Q1T1z3q5c"],[94523,"jP4_n_w_tXd_wHP_y29_3uU_597_7ti_9k7_-Md_-Dm_9jP_8Sx_56M_2Bh_zpN_xA'
    '6_soj_mwR_jQM_cIM_ZAR_Voa_TIj_QIx_LpN_Hpw_EaZ_CDD_BDn_BEl_CNL_D1q_FmB_H2a_KOt_O_P_Tvm_Y30_bv4.yO51T_sea_seG_s1x2'
    'l_pVe_m1Z1o5V_pdM7G_sco_tkE506y_x8G_zz97D_1jl_1jL0px7zaxp_waT_vqE_uBz_rhk1izSzVxF_jos_gIp_cQs_Y40_WJB_UJM_SJd_Qh'
    '2_Oh_0g0n_Mim1YyOyy1h3V4n7Z8r_ND97054_RsR71_Vco4N2w02y4_RUo_PUi_Ncj0K1h_LdT5h6T_RlOu3o2vzJxc_M2B5c7uf_RFm6q4j_R-'
    'G_Lmr01_HWI_Edj_CtD_CM0_Bka_BkB_Brs_CLT_DK6_Eak_Hh8_LBa_NpH_Qg1_Ugj_ZoV_cwR_gIQ_jAR_l4V_n4a_r4o_vo7_zhW_3p9_5aT_'
    '7Kv_8zU_9bx_9cf_8NI_7Nc_5d0_12c.RsIzgy__NT4xKzY_JDd2c4w747-901p_NiP_PSA6q51_SRj75_VhI_YY6_bAy_eIs_hot_kYx_nA7_pJ'
    'I8U_rBm_qZ10gzk_miE_kKB_eZv_b5xz_yuzr1D4i5Xw59_Zy0_ZbDzOyr_UzX_SLUyr1d592i408A506y614j3x15zM.xUDzgyi1O1L_tjh6k6q'
    '8H8Q4Mk3c1pz1ylziC_t60_tiW0o_rB4365S6T8P8v6A_wKd3S2V8h9E9K67_1LY_0jt_zD8.ntK_glLyC1t1TxJ_Ykq378e_b0P_b721H5H_bkK'
    'ztznxS_Vkgyd0O386M6I4t2d_XDZ8j9l7U3e1SxA74_aKz2f1J0T3f_aJ_5zj6q94_fh1_jCC_l6H_nyG8D845Z636b_tSf_taz_s8P_rkt_qc_z'
    'n.RCG3gJ3p.iz06N380v021Y3O6X.qr05y362H0X1X3Q5d.YEM793ZzWzC0D3x7x.X8Ize1N347F6w6a3Q.M1W1T2-_M8z5qr6v_RUs_T8656U_P'
    'tM.jXz1R389v0azl1T_hW20U_emr2I_eOT5P2G5S1O_d9m_btg1N1W_XVR2m_W8tq51_ak65b4k5y8M_g1R_ltR4n2x7M_m1x2VzF7N4i_pWV_rm'
    's4G1a1z1S_r_T3rzlyMys.g3zzg1t_evD_cW6010yE6z2uzO3Q4kn2-348Z8G60584K15yrzBzY5A7T_dfoU0cxr_Xnp_Ufg_PXH_Me03f5w_PWb'
    '_SeM_StT40879bw3pzGo_dVt_dmq_ge25e_hXt.tnV1w1t_rO_V6m3e_qWc1o_qN4ygy72i4Z7M_sFt4l_ruc_vmy8u2T.VVoHS.pWMy6ct1T4Z2'
    'Hr9j.bWj_bF_j1tL4j_auc3M5b.gV_ryIa5a.aOd1Sg.p223Cz67V.c3U4X1Q1VS3r.cfRDdm.pHcdC1xo"]],"geometry_sha256":"e8d0fad'
    '8f7747f66546265b2b4e9bd1d3df24f2892d963363855f1175dc53eb8","curve_profile":"VOICE_CUBIC1_COS0.7"}}'
)
_CONTOUR_DECODER_JS=(
    "const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';\nfunction unpack(s){if(typeof s!=='st"
    "ring'||!s.length||s.length>40000||!/^[-A-Za-z0-9_.~]+$/.test(s))throw Error('SYNTAX');let out='';for(let i=0;i<s"
    ".length;){let c=s[i++];if(c!=='~'){out+=c;if(out.length>60000)throw Error('LIMIT');continue}if(i+3>s.length||![s"
    "[i],s[i+1],s[i+2]].every(x=>A.includes(x)))throw Error('TOKEN');let n=A.indexOf(s[i++])+6,d=A.indexOf(s[i++])*64"
    "+A.indexOf(s[i++]);if(d<=0||d>out.length||n<6||n>69||out.length+n>60000)throw Error('INVALID_BACKREF');for(let j"
    "=0;j<n;j++)out+=out[out.length-d]}return out}\nfunction decode(s){return unpack(s).split('.').map(t=>{let i=0,x=0"
    ",y=0;const pt=()=>{if(i+3>t.length)throw Error('POINT');let v=A.indexOf(t[i])*4096+A.indexOf(t[i+1])*64+A.indexO"
    'f(t[i+2]);i+=3;x=Math.floor(v/512);y=v%512};pt();let p=[[x,y]];while(i<t.length){let c=A.indexOf(t[i++]);if(c==='
    "63)pt();else if(c<49){x+=Math.floor(c/7)-3;y+=c%7-3}else{if(i>=t.length)throw Error('DELTA');let v=(c-49)*64+A.i"
    "ndexOf(t[i++]);if(v>=841)throw Error('DELTA');x+=Math.floor(v/29)-14;y+=v%29-14}if(x<0||x>=512||y<0||y>=512||(p["
    "p.length-1][0]===x&&p[p.length-1][1]===y))throw Error('POINT');p.push([x,y])}if(p.length<3)throw Error('CONTOUR'"
    ');return p})}\nfunction curve(p,smooth,corner){const n=p.length,fmt=v=>v.toFixed(3),ctrl=(a,b,c)=>{let x=b[0]-a[0'
    '],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1],l=Math.hypot(x,y),m=Math.hypot(u,v),h=Math.hypot(x+u,y+v),f=(x*u+y*v)/(l*m'
    ')>=corner?Math.min(l,m)*smooth/(3*Math.max(h,1e-8)):0;return [(x+u)*f,(y+v)*f]};let d=`M${p[0][0]} ${p[0][1]}`;f'
    'or(let i=0;i<n;i++){let a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n],v=ctrl(a,b,c),w=ctrl(b,c,e);d+=`C${fmt(b'
    "[0]+v[0])} ${fmt(b[1]+v[1])} ${fmt(c[0]-w[0])} ${fmt(c[1]-w[1])} ${fmt(c[0])} ${fmt(c[1])}`}return d+'Z'}\nfuncti"
    "on paths(item){return item.layers.map(([alpha,s])=>[alpha,decode(s).map((p,i)=>curve(p,item.role==='logo'?(i<2?1"
    ":1.5):1,item.role==='logo'&&i<2?-.3:.7)).join('')])}\nif(typeof module!=='undefined')module.exports={unpack,decod"
    'e,curve,paths};\n'
)


def prepare_contour(role,*,head,trusted_head,admitted_a=False,local_bytes=None):
    """Prepare the pinned compact geometry, with no display effect or native witness."""
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    if role=='voice' and admitted_a is not True: raise ValueError('NO_ADMITTED_A')
    if type(local_bytes) is not bytes or not brand.checked(role,local_bytes): raise ValueError('ASSET_BYTES_INVALID')
    item=json.loads(_CONTOUR_DATA_JSON)[role]
    source=brand.SPECS[role][2]
    profile={'logo':'LOGO_RING1_CORE1.5_COS0.7','voice':'VOICE_CUBIC1_COS0.7'}[role]
    if set(item)!={'role','source_sha256','encoding','grid','layers','geometry_sha256','curve_profile'} or (item['role'],item['source_sha256'],item['encoding'],item['grid'],item['curve_profile'])!=(role,source,CONTOUR_ENCODING,512,profile):
        raise ValueError('CONTOUR_IDENTITY_INVALID')
    layers=item['layers']
    if type(layers) is not list or len(layers)!={'logo':1,'voice':6}[role] or any(type(x) is not list or len(x)!=2 or type(x[0]) is not int or not 1<=x[0]<=100000 or type(x[1]) is not str or not x[1] for x in layers) or sum(len(x[1]) for x in layers)>{'logo':2000,'voice':13000}[role]:
        raise ValueError('CONTOUR_PAYLOAD_INVALID')
    digest=brand.hashlib.sha256(json.dumps([CONTOUR_ENCODING,role,source,512,profile,layers],separators=(',',':'),ensure_ascii=True).encode('ascii')).hexdigest()
    if digest!=_CONTOUR_PINS[role] or digest!=item['geometry_sha256']: raise ValueError('CONTOUR_DIGEST_INVALID')
    if brand.hashlib.sha256(_CONTOUR_DECODER_JS.encode('utf-8')).hexdigest()!=_CONTOUR_DECODER_SHA256: raise ValueError('CONTOUR_DECODER_INVALID')
    return dict(role=role,head=head,method='INLINE_CONTOUR_512',authority=0,display_px=48,effect='DISPLAY_ONLY',
                sha256=source,geometry_sha256=digest,geometry_encoding=CONTOUR_ENCODING,
                geometry_item=item,decoder_js=_CONTOUR_DECODER_JS,decoder_sha256=_CONTOUR_DECODER_SHA256,
                assurance='VERIFIED_SOURCE_LOSSY_CUBIC_CONTOUR',native_visibility='NOT_ATTESTED',attempted=False)

# R4.5: mandatory phase evaluation, never a renderer or a permission grant.
# The caller supplies observed source/capabilities and actually observed owner events.
BRIDGE_SCHEMA='ikant-host-brand-bridge/1'
_BRIDGE_PHASES=('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','HOST_ONLY','NO_NEW_A','ADMITTED','UNRESOLVED')
_BRIDGE_NO_FIELD=('H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A')
# Independent expected decoded path digests already pinned by the R4.4 oracle.
_BRIDGE_PATH_PINS={'logo':'7d5105e2778f6a300c4274f510161ada745a07501c31ba7ec20ee0874cef8948','voice':'9e079a3af1fc57a4f32a3b48fe9f20653be64c007f1280373d3c66590877cd46'}

def _bridge_hash(value):
    return brand.hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode('utf-8')).hexdigest()

def _bridge_token(x):
    return type(x) is str and bool(x.strip()) and len(x)<=256

def prepare_frame_brand(*,head,trusted_head,phase,frame_id,assets,capabilities=(),denied=(),surface=None,configuration=None,adapters=None,observations=(),rights=None,public_fetch_allowed=False,metadata=None,allow_geometry=False,field=None,expected_plan_sha256=None,fresh_admission=False,owner_observation=None,uncertain=False):
    """Evaluate every role once; side-effect free. Never infer actual capabilities.

    H0 works with independently verified bytes and helper, no Node or ZIP.
    FIELD is an observed read-only projection; its cached A is not a new turn.
    All rights, capability, freshness and channel facts are caller observations.
    """
    if not brand.valid_pin(head,trusted_head) or phase not in _BRIDGE_PHASES or not _bridge_token(frame_id):
        raise ValueError('BRIDGE_SCOPE_INVALID')
    if type(assets) is not dict or not set(assets)<=set(brand.SPECS) or any(v is not None and type(v) is not bytes for v in assets.values()):
        raise ValueError('BRIDGE_ASSETS_INVALID')
    if rights is None: rights={}
    if type(rights) is not dict or not set(rights)<=set(brand.SPECS) or any(type(v) is not bool for v in rights.values()):
        raise ValueError('BRIDGE_RIGHTS_INVALID')
    if type(fresh_admission) is not bool or type(uncertain) is not bool or type(allow_geometry) is not bool or type(public_fetch_allowed) is not bool:
        raise ValueError('BRIDGE_BOOLEAN_INVALID')
    binding=None
    if field is not None:
        # Same verified root, existing projection owner. No dynamic caller path.
        spec=importlib.util.spec_from_file_location('field_brand_owner',pathlib.Path(__file__).with_name('oneshell-field-projection.py'))
        owner=importlib.util.module_from_spec(spec); spec.loader.exec_module(owner)
        binding=owner.brand_obligation(field)
        if field.get('brand_obligation')!=binding or binding['plan_sha256']!=expected_plan_sha256 or (binding['head'],binding['phase'])!=(head,phase):
            raise ValueError('BRIDGE_FIELD_BINDING_INVALID')
    elif phase not in _BRIDGE_NO_FIELD or expected_plan_sha256 is not None:
        raise ValueError('BRIDGE_FIELD_REQUIRED')
    if fresh_admission and (phase!='ADMITTED' or binding is None or field.get('status')!='LOCAL_PLAN_COMPILED'
            or field.get('source_head')!=head or field.get('new_turn') is not False
            or type(owner_observation) is not dict or owner_observation!=binding['owner_binding']
            or owner_observation.get('new_turn') is not True):
        raise ValueError('BRIDGE_FRESHNESS_INVALID')
    if not fresh_admission and owner_observation is not None: raise ValueError('BRIDGE_UNEXPECTED_OWNER_OBSERVATION')
    if type(capabilities) not in (list,tuple,set,frozenset) or type(denied) not in (list,tuple,set,frozenset) or type(observations) not in (list,tuple):
        raise ValueError('BRIDGE_CAPABILITIES_INVALID')
    if any(type(x) is not str or x not in ORDER for x in capabilities) or any(type(x) is not str or x not in (*ORDER,'all') for x in denied):
        raise ValueError('BRIDGE_CAPABILITIES_INVALID')
    scoped=_bridge_token(surface) and _bridge_token(configuration) and type(adapters) is dict
    if adapters is not None and (type(adapters) is not dict or any(k not in ORDER or not _bridge_token(v) for k,v in adapters.items())):
        raise ValueError('BRIDGE_ADAPTER_INVALID')
    if metadata is None: metadata={}
    if type(metadata) is not dict or not set(metadata)<=set(brand.SPECS): raise ValueError('BRIDGE_METADATA_INVALID')
    if any(v is not None and not _bridge_token(v) for v in (surface,configuration)): raise ValueError('BRIDGE_SURFACE_INVALID')
    # Separate HTML preview is not inline. The pre-existing narrow public reference
    # is allowed only with separate permission and exact metadata, never fetched here.
    inline=tuple(c for c in ORDER if c in capabilities and c!='html_data_uri')
    roles=[]
    for role,placement in (('logo','R0_HEADER'),('voice','R2_ADMITTED_A')):
        applicable=role=='logo' or (phase=='ADMITTED' and fresh_admission and binding is not None)
        row={'role':role,'placement':placement,'applicable':applicable,'source_sha256':brand.SPECS[role][2],
             'selection':None,'expected_path_sha256':None,'refuted_adapters':[],'attempt':'NOT_ATTEMPTED','visibility':'NOT_ATTESTED'}
        if not applicable: reason='NO_FRESH_ADMITTED_A'
        elif uncertain or phase=='UNRESOLVED': reason='UNCERTAIN_EFFECT_RECONCILE'
        elif 'all' in denied: reason='PLATFORM_DENIED'
        elif rights.get(role) is not True: reason='RIGHTS_NOT_OBSERVED'
        elif assets.get(role) is None and not (public_fetch_allowed and 'pinned_public_url' in inline): reason='ASSET_BYTES_UNAVAILABLE'
        elif assets.get(role) is not None and not brand.checked(role,assets[role]): reason='ASSET_BYTES_INVALID'
        elif not scoped: reason='SURFACE_CONTEXT_UNOBSERVED'
        elif not inline: reason='NO_OBSERVED_INLINE_CAPABILITY'
        else:
            selected=plan(role,head=head,trusted_head=trusted_head,admitted_a=applicable,local_bytes=assets.get(role),metadata=metadata.get(role),public_fetch_allowed=public_fetch_allowed,
                          capabilities=inline,denied=denied,surface=surface,configuration=configuration,adapters=adapters,
                          observations=observations,allow_geometry=allow_geometry)
            row['refuted_adapters']=selected.get('refuted_adapters',[])
            if selected['method']=='OMIT':
                reason=selected['reason']
                if reason=='NO_ELIGIBLE_RENDERER':
                    bound=[c for c in inline if c in adapters]
                    viable=[c for c in bound if c not in denied and adapters[c] not in row['refuted_adapters']]
                    if not bound: reason='INLINE_ADAPTER_UNBOUND'
                    elif not viable: reason='INLINE_ADAPTER_REFUTED_OR_DENIED'
                    elif all(c in ('inline_contour_512','inline_geometry_34') for c in viable) and allow_geometry is not True: reason='GEOMETRY_SCOPE_NOT_AUTHORIZED'
                    elif viable==['pinned_public_url']: reason='PUBLIC_REFERENCE_NOT_QUALIFIED'
                    else: reason='NO_ELIGIBLE_INLINE_ROUTE'
            else:
                row['selection']=selected; reason='INLINE_CANDIDATE_PREPARED'
                if selected['method']=='INLINE_CONTOUR_512': row['expected_path_sha256']=_BRIDGE_PATH_PINS[role]
        row['reason']=reason; roles.append(row)
    packet={'schema':BRIDGE_SCHEMA,'head':head,'phase':phase,'frame_id':frame_id,'surface':surface,'configuration':configuration,
            'plan_sha256':expected_plan_sha256,'A_sha256':binding['A_sha256'] if binding else None,'roles':roles,
            'order':['ESITO','A','B','PROVA','EDGE','NEXT'],'frame_count':1,
            'authority':0,'new_turn':False,'reading_effect':'NONE','native_visibility':'NOT_ATTESTED'}
    return {'packet':packet,'packet_sha256':_bridge_hash(packet)}


def _validate_bridge_packet(prepared):
    p=prepared['packet']; digest=_bridge_hash(p)
    if prepared.get('packet_sha256')!=digest or p.get('schema')!=BRIDGE_SCHEMA or type(p.get('authority')) is not int or p['authority']!=0 or p.get('new_turn') is not False or p.get('reading_effect')!='NONE' or p.get('native_visibility')!='NOT_ATTESTED':
        raise ValueError('BRIDGE_PACKET_INVALID')
    if not brand.valid_pin(p.get('head'),p.get('head')) or p.get('phase') not in _BRIDGE_PHASES or not _bridge_token(p.get('frame_id')):
        raise ValueError('BRIDGE_PACKET_SCOPE_INVALID')
    if p.get('order')!=['ESITO','A','B','PROVA','EDGE','NEXT'] or type(p.get('frame_count')) is not int or p['frame_count']!=1:
        raise ValueError('BRIDGE_PACKET_FRAME_INVALID')
    rows=p.get('roles')
    if type(rows) is not list or len(rows)!=2: raise ValueError('BRIDGE_PACKET_ROLES_INVALID')
    for r,(role,placement) in zip(rows,(('logo','R0_HEADER'),('voice','R2_ADMITTED_A'))):
        if r['role']!=role or r['placement']!=placement or r['source_sha256']!=brand.SPECS[role][2] or r['attempt']!='NOT_ATTEMPTED' or r['visibility']!='NOT_ATTESTED' or type(r['applicable']) is not bool or (role=='logo' and not r['applicable']) or (role=='voice' and r['applicable'] and (p['phase']!='ADMITTED' or not p.get('A_sha256'))):
            raise ValueError('BRIDGE_PACKET_ROLE_INVALID')
        s=r['selection']
        if s is None:
            if r['expected_path_sha256'] is not None: raise ValueError('BRIDGE_PATH_INVALID')
            continue
        if not r['applicable'] or r['reason']!='INLINE_CANDIDATE_PREPARED' or s.get('role')!=role or s.get('head')!=p['head'] or s.get('native_visibility')!='NOT_ATTESTED' or s.get('attempted') is not False or s.get('presentation')!='INLINE_CANDIDATE' or s.get('method') not in tuple(METHODS[c] for c in ORDER if c!='html_data_uri') or type(s.get('authority')) is not int or s.get('authority')!=0:
            raise ValueError('BRIDGE_PACKET_SELECTION_INVALID')
        if (s.get('surface'),s.get('configuration'))!=(p['surface'],p['configuration']) or not _bridge_token(s.get('adapter')) or s.get('effect')!='DISPLAY_ONLY' or s.get('plan_scope')!='SURFACE_SCOPED_PLAN_ONLY':
            raise ValueError('BRIDGE_PACKET_ADAPTER_INVALID')
        if s['method']=='INLINE_CONTOUR_512':
            if s.get('geometry_item')!=json.loads(_CONTOUR_DATA_JSON)[role] or s.get('geometry_sha256')!=_CONTOUR_PINS[role] or s.get('decoder_js')!=_CONTOUR_DECODER_JS or s.get('decoder_sha256')!=_CONTOUR_DECODER_SHA256 or r['expected_path_sha256']!=_BRIDGE_PATH_PINS[role]:
                raise ValueError('BRIDGE_CONTOUR_INVALID')
        elif s['method']=='INLINE_GEOMETRY_34':
            if s.get('geometry_sha256')!=_GEOMETRY_DIGESTS[role] or tuple(s.get('geometry_rows',()))!=_GEOMETRY_ROWS[role] or s.get('geometry_encoding')!=GEOMETRY_ENCODING or s.get('sha256')!=r['source_sha256']:
                raise ValueError('BRIDGE_GEOMETRY_INVALID')
        elif s['method']=='PINNED_PUBLIC_URL':
            if s.get('uri')!=f"https://raw.githubusercontent.com/Luke883i/iKant-EDU/{p['head']}/assets/branding/{brand.SPECS[role][0]}" or s.get('assurance')!='METADATA_ONLY_RENDERED_BYTES_UNVERIFIED':
                raise ValueError('BRIDGE_PUBLIC_REFERENCE_INVALID')
        elif s.get('sha256')!=r['source_sha256']: raise ValueError('BRIDGE_SOURCE_INVALID')
        if s['method']!='INLINE_CONTOUR_512' and r['expected_path_sha256'] is not None: raise ValueError('BRIDGE_PATH_INVALID')
    return p,digest


def compare_brand_report(prepared,report):
    """Compare independently supplied authoring facts; never certify native pixels.

    No retry is implemented. An uncertain attempt needs external reconciliation.
    The returned facts supplement, never replace, original FIELD/machine EDGE.
    """
    p,digest=_validate_bridge_packet(prepared)
    keys={'packet_sha256','frame_id','head','surface','configuration','A_sha256','order','frame_count','roles'}
    if type(report) is not dict or set(report)!=keys or any(report[k]!=p[k] for k in ('frame_id','head','surface','configuration','A_sha256','order','frame_count')) or type(report.get('frame_count')) is not int or report['packet_sha256']!=digest:
        raise ValueError('BRIDGE_REPORT_SCOPE_INVALID')
    rows=report['roles']; expected=p['roles']
    if type(rows) is not list or len(rows)!=len(expected): raise ValueError('BRIDGE_REPORT_ROLES_INVALID')
    result=[]
    for r,e in zip(rows,expected):
        if type(r) is not dict or set(r)!={'role','placement','source_sha256','method','geometry_sha256','path_sha256','outcome'} or any(r[k]!=e[k] for k in ('role','placement','source_sha256')):
            raise ValueError('BRIDGE_REPORT_ROLE_INVALID')
        s=e['selection']; method=s['method'] if s else None; geom=s.get('geometry_sha256') if s else None
        if (r['method'],r['geometry_sha256'])!=(method,geom): raise ValueError('BRIDGE_REPORT_SELECTION_INVALID')
        if r['outcome'] not in ('NOT_ATTEMPTED','AUTHORED','UNSUPPORTED','FAILED','UNCERTAIN') or (s is None and r['outcome']!='NOT_ATTEMPTED'):
            raise ValueError('BRIDGE_REPORT_OUTCOME_INVALID')
        if r['path_sha256']!=(e['expected_path_sha256'] if r['outcome']=='AUTHORED' else None): raise ValueError('BRIDGE_REPORT_PATH_INVALID')
        result.append({'role':r['role'],'outcome':r['outcome'],'visibility':'NOT_ATTESTED'})
    return {'status':'MATCHED_SUPPLIED_BRAND_REPORT_ONLY','packet_sha256':digest,'roles':result,
            'reconcile_required':any(r['outcome']=='UNCERTAIN' for r in result),'native_visibility':'NOT_ATTESTED','authority':0,'new_turn':False}


def author_frame_brand(prepared,author,*,first_attempt=False):
    """One actual authoring callback if available, not client/native attestation.

    Host must observe first_attempt for this frame; a stateless helper cannot
    authenticate it. No retry, dispatcher, journal or state mutation here.
    """
    p,digest=_validate_bridge_packet(prepared)
    base={'packet_sha256':digest,'native_visibility':'NOT_ATTESTED','authority':0,'new_turn':False}
    if first_attempt is not True: return dict(base,status='NOT_ATTEMPTED',reason='FIRST_ATTEMPT_NOT_OBSERVED')
    if any(r['reason']=='UNCERTAIN_EFFECT_RECONCILE' for r in p['roles']): return dict(base,status='NOT_ATTEMPTED',reason='UNCERTAIN_EFFECT_RECONCILE')
    if not any(r['selection'] for r in p['roles']): return dict(base,status='NOT_ATTEMPTED',reason='NO_PREPARED_INLINE_ROLE')
    if not callable(author): return dict(base,status='NOT_ATTEMPTED',reason='AUTHOR_ADAPTER_UNAVAILABLE')
    # Copy prevents the adapter from mutating the validated candidate in place.
    from copy import deepcopy
    try:
        report=author(deepcopy(prepared))
        comparison=compare_brand_report(prepared,report)
    except Exception:
        return dict(base,status='CALL_UNCERTAIN',reason='AUTHOR_RETURN_OR_REPORT_INVALID',reconcile_required=True)
    if comparison['reconcile_required']:
        return dict(base,status='CALL_UNCERTAIN',reason='AUTHOR_REPORTED_UNCERTAIN',comparison=comparison,reconcile_required=True)
    return dict(base,status='CALL_RETURNED',comparison=comparison,reconcile_required=False)


def contour_authoring_recipe(prepared):
    """Minimal declarative inline handoff for an actual Host shape adapter.

    No native UI API or execution; use only the selected source-bound data.
    Caller must independently verify prepared source and first-attempt scope.
    Non-contour methods remain with their existing supported operation.
    """
    p,digest=_validate_bridge_packet(prepared)
    tiles=[]
    for r in p['roles']:
        s=r['selection']
        if s is None or s['method']!='INLINE_CONTOUR_512': continue
        tiles.append({'role':r['role'],'placement':r['placement'],'source_sha256':r['source_sha256'],
                      'geometry_sha256':s['geometry_sha256'],'path_sha256':r['expected_path_sha256'],
                      'geometry_item':s['geometry_item'],'decoder_js':s['decoder_js'],'decoder_sha256':s['decoder_sha256'],
                      'viewBox':[0,0,512,512],'display_px':48,'background':'white','fill':'black','fill_rule':'evenodd',
                      'opacity_divisor':100000,'text_independent':True})
    return {'schema':'ikant-contour-authoring-recipe/1','packet_sha256':digest,'head':p['head'],'frame_id':p['frame_id'],
            'surface':p['surface'],'configuration':p['configuration'],'tiles':tiles,
            'dispositions':[{'role':r['role'],'reason':r['reason'],'method':r['selection']['method'] if r['selection'] else None} for r in p['roles']],
            'authority':0,'new_turn':False,'native_visibility':'NOT_ATTESTED','attempted':False}


# R4.12: narrow RAW Markdown fallback. No platform hook or renderer.
# The independent capture must come from the actual Host authoring boundary.
# A generated candidate, callback return, or synthetic capture is not delivery.
_RAW_TITLE='OneShell v.1.0 \u2014 Ambiente: iKant-EDU'
_RAW_SLOTS=('ESITO','A','B','PROVA','EDGE','NEXT')


def raw_frame_source(prepared, slots):
    p,digest=_validate_bridge_packet(prepared)
    if p['phase']=='UNRESOLVED' or any(r['reason']=='UNCERTAIN_EFFECT_RECONCILE' for r in p['roles']):
        raise ValueError('RAW_RECONCILE_FIRST')
    if type(slots) is not dict or set(slots)!=set(_RAW_SLOTS) or any(type(v) is not str for v in slots.values()):
        raise ValueError('RAW_SLOTS_INVALID')
    if not slots['ESITO'] or any(c in slots['ESITO'] for c in ('\n','\r','`','<','>','[',']','!','*','~','\\')):
        raise ValueError('RAW_STATUS_NOT_LITERAL')
    A=slots['A']
    if (brand.hashlib.sha256(A.encode('utf-8')).hexdigest() if A else None)!=p['A_sha256']:
        raise ValueError('RAW_A_MISMATCH')
    if bool(A)!=(p['phase']=='ADMITTED' and p['roles'][1]['applicable']):
        raise ValueError('RAW_FRESH_A_REQUIRED')
    refs={}
    for role,spec in brand.SPECS.items():
        uri=f'https://raw.githubusercontent.com/Luke883i/iKant-EDU/{p["head"]}/assets/branding/{spec[0]}'
        if any(uri in v for v in slots.values()): raise ValueError('RAW_REFERENCE_IN_SLOT')
    for r in p['roles']:
        s=r['selection']
        if s is None: continue
        if s['method']!='PINNED_PUBLIC_URL': raise ValueError('RAW_OTHER_ADAPTER_SELECTED')
        refs[r['role']]='!['+('OneShell' if r['role']=='logo' else 'iKant')+']('+s['uri']+')'
    # Textual Markdown fallback: exact A is a standalone byte-preserved region.
    # Compact sizing and native adjacency are separate external obligations.
    header=(refs['logo']+' ' if 'logo' in refs else '')+'**'+_RAW_TITLE+'**'
    parts=[header,'**ESITO**\n'+slots['ESITO']]
    if 'voice' in refs: parts.append(refs['voice'])
    if A: parts.append(A)
    for k in ('B','PROVA','EDGE','NEXT'): parts.append('**'+k+'**\n'+slots[k])
    source='\n\n'.join(parts)
    return {'schema':'ikant-raw-frame-source/1','packet_sha256':digest,'frame_id':p['frame_id'],
            'head':p['head'],'surface':p['surface'],'configuration':p['configuration'],
            'source':source,'source_sha256':brand.hashlib.sha256(source.encode('utf-8')).hexdigest(),
            'selected_roles':list(refs),'authority':0,'new_turn':False,'native_visibility':'NOT_ATTESTED'}


def audit_raw_capture(prepared, slots, capture=None):
    expected=raw_frame_source(prepared,slots)
    result={'packet_sha256':expected['packet_sha256'],'frame_id':expected['frame_id'],
            'authority':0,'new_turn':False,'native_visibility':'NOT_ATTESTED'}
    p=prepared['packet']
    result['roles']=[{'role':r['role'],'selection':r['selection']['method'] if r['selection'] else None,
                      'reason':r['reason']} for r in p['roles']]
    if capture is None:
        return dict(result,status='AUTHOR_SOURCE_NOT_OBSERVED',matched=False)
    keys={'packet_sha256','frame_id','head','surface','configuration','source'}
    if type(capture) is not dict or set(capture)!=keys or any(capture[k]!=expected[k] for k in keys-{'source'}) or type(capture['source']) is not str:
        raise ValueError('RAW_CAPTURE_SCOPE_INVALID')
    actual=capture['source']
    result['captured_source_sha256']=brand.hashlib.sha256(actual.encode('utf-8')).hexdigest()
    if actual!=expected['source']:
        for r in result['roles']:
            if r['selection']=='PINNED_PUBLIC_URL':
                s=next(x['selection'] for x in p['roles'] if x['role']==r['role'])
                ref='!['+('OneShell' if r['role']=='logo' else 'iKant')+']('+s['uri']+')'
                r['authoring']='REFERENCE_ABSENT' if ref not in actual else 'SOURCE_MISMATCH'
        return dict(result,status='AUTHOR_SOURCE_MISMATCH',matched=False)
    for r in result['roles']:
        r['authoring']='REFERENCE_IN_MATCHED_SOURCE' if r['selection']=='PINNED_PUBLIC_URL' else 'NOT_SELECTED'
    selected=len(expected['selected_roles']); required=sum(r['applicable'] for r in p['roles'])
    return dict(result,status=('NO_RAW_SELECTED' if not selected else 'PARTIAL_RAW_CAPTURE_SOURCE_ONLY' if selected<required else 'MATCHED_CAPTURE_SOURCE_ONLY'),matched=True,raw_coverage=f'{selected}/{required}')

# OS/3 (OneShell v3) Last Mile: reuse the RAW compiler and immutable transport.
# User-authorized public reference attempts may be unqualified on a new surface;
# this is NOT an observed capability, platform permission or a visibility receipt.
V3_PROFILE='OS/3'


def v3_handoff_assets(root, *, head, trusted_head):
    """Read only the two canonical assets from an already Stage-0-verified root.

    This is a consumer readback, not an archive authenticator. The caller must
    independently authenticate the whole ZIP, helper and source lock first.
    No path, answer, credential, diary or state is emitted to a remote service.
    """
    if not brand.valid_pin(head,trusted_head): raise ValueError('V3_PIN_INVALID')
    root=pathlib.Path(root).resolve(strict=True)
    def read(rel):
        path=root/rel
        if path.resolve(strict=True)!=path or not path.is_file(): raise ValueError('V3_FILE_INVALID')
        return path.read_bytes()
    lock=json.loads(read('source-lock.json'))
    if (lock.get('repository'),lock.get('head'),lock.get('handoff_profile'))!=(brand.REPOSITORY,head,'OS2_SINGLE_OWNER'):
        raise ValueError('V3_LOCK_INVALID')
    host=lock.get('handoff_host',{})
    if host.get('profile') not in ('FIELD3_HOST_EXTENSION/2','FIELD3_HOST_EXTENSION/3'): raise ValueError('V3_HOST_PROFILE_INVALID')
    rows=[lock.get('handoff_brand',{})]+host.get('components',[])
    assets={}; metadata={}
    for role,(name,blob,digest,size,_) in brand.SPECS.items():
        path='assets/branding/'+name
        matches=[row for row in rows if row.get('path')==path]
        if len(matches)!=1 or matches[0].get('sha')!=blob or matches[0].get('sha256')!=digest:
            raise ValueError('V3_ASSET_LOCK_INVALID')
        data=read(path)
        if not brand.checked(role,data): raise ValueError('V3_ASSET_BYTES_INVALID')
        assets[role]=data
        metadata[role]={'repository':brand.REPOSITORY,'path':path,'blob':blob,'size':size,'head':head}
    return {'assets':assets,'metadata':metadata}


def prepare_v3_frame(*, public_attempt_authorized=False, adapter_observed=False,
                     public_fetch_allowed=False, **scope):
    """One RAW policy: observed adapter OR explicit unqualified public attempt.

    The two booleans are distinct caller observations. Explicit attempt scope
    cannot override rights, public-fetch permission, denial or prior refutation.
    No assertion is made about renderer support or actual platform delivery.
    """
    if any(type(x) is not bool for x in (public_attempt_authorized,adapter_observed,public_fetch_allowed)):
        raise ValueError('V3_BOOLEAN_INVALID')
    if any(k in scope for k in ('capabilities','allow_geometry','adapters')):
        raise ValueError('V3_POLICY_OVERRIDE')
    eligible=public_fetch_allowed and (adapter_observed or public_attempt_authorized)
    prepared=prepare_frame_brand(**scope,capabilities=['pinned_public_url'] if eligible else [],
        adapters={'pinned_public_url':'raw-markdown'},allow_geometry=False,public_fetch_allowed=public_fetch_allowed)
    return {'profile':V3_PROFILE,'prepared':prepared,
            'route_assurance':('OBSERVED_ADAPTER_CANDIDATE' if eligible and adapter_observed else
              'UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT' if eligible else 'NO_PUBLIC_REFERENCE_ATTEMPT'),
            'native_visibility':'NOT_ATTESTED','authority':0,'new_turn':False}


def v3_author_frame(v3, slots, emit):
    """Offer the exact complete source once to a real supported author adapter.

    No retry/replay; the callback is only an authoring boundary. It may return
    True for acceptance of the call, never as evidence of actual pixels. A
    separate independent source capture is required for audit_raw_capture.
    """
    if v3.get('profile')!=V3_PROFILE or not callable(emit): raise ValueError('V3_AUTHOR_INVALID')
    prepared=v3['prepared']; recipe=raw_frame_source(prepared,slots)
    rows=prepared['packet']['roles']
    required=[r['role'] for r in rows if r['applicable']]
    selected=recipe['selected_roles']
    result={'profile':V3_PROFILE,'packet_sha256':recipe['packet_sha256'],'frame_id':recipe['frame_id'],
        'source_sha256':recipe['source_sha256'],'required_roles':required,'selected_roles':selected,
        'missing_roles':[r for r in required if r not in selected],
        'route_assurance':v3['route_assurance'],'native_visibility':'NOT_ATTESTED',
        'capture':'AUTHOR_SOURCE_NOT_OBSERVED','authority':0,'new_turn':False}
    try:
        accepted=emit(recipe['source']) is True
    except Exception:
        accepted=False
    return dict(result, status='AUTHOR_CALL_RETURNED_NO_CAPTURE' if accepted else 'AUTHOR_CALL_UNCERTAIN',
        disposition='NO_RETRY' if accepted else 'RECONCILE_NO_RETRY')

# OS/3.1: one composition boundary consuming the existing FIELD owner.
# This profile is a proposal/render recipe, never a cognitive event or native UI receipt.
def prepare_v31_frame(field, *, expected_plan_sha256, head, trusted_head, frame_id,
                      assets, metadata, rights, surface, configuration,
                      public_fetch_allowed=False, public_attempt_authorized=False,
                      adapter_observed=False, denied=(), observations=(),
                      owner_observation=None, pending_original=False,
                      uncertain_effect=False, runner_lost=False, local_reference_only=False):
    if type(local_reference_only) is not bool or (local_reference_only and (surface!='verified-local-reference' or public_fetch_allowed or public_attempt_authorized or adapter_observed or observations)):
        raise ValueError('LOCAL_REFERENCE_SCOPE_INVALID')
    if not brand.valid_pin(head,trusted_head) or not all(_bridge_token(x) for x in (frame_id,surface,configuration)):
        raise ValueError('V31_SCOPE_INVALID')
    if any(type(x) is not bool for x in (public_fetch_allowed,public_attempt_authorized,adapter_observed)):
        raise ValueError('V31_PERMISSION_INVALID')
    if (type(assets) is not dict or type(metadata) is not dict or type(rights) is not dict or
        any(not set(x)<=set(brand.SPECS) for x in (assets,metadata,rights)) or
        any(v is not None and type(v) is not bytes for v in assets.values()) or
        any(type(v) is not bool for v in rights.values()) or
        type(denied) not in (tuple,list,set,frozenset) or any(x not in (*ORDER,'all') for x in denied)):
        raise ValueError('V31_ASSET_SCOPE_INVALID')
    spec=importlib.util.spec_from_file_location('field31_owner',pathlib.Path(__file__).with_name('oneshell-field-projection.py'))
    owner=importlib.util.module_from_spec(spec); spec.loader.exec_module(owner)
    view=owner.field31_view(field,expected_plan_sha256=expected_plan_sha256,owner_observation=owner_observation,
            pending_original=pending_original,uncertain_effect=uncertain_effect,runner_lost=runner_lost)
    if view['source_head']!=head: raise ValueError('V31_FIELD_PIN_INVALID')
    eligible=public_fetch_allowed and (public_attempt_authorized or adapter_observed)
    roles=[]
    for role,placement,px in (('logo','R0_HEADER',34),('voice','R2_A_IDENTITY',46)):
        row={'role':role,'placement':placement,'display_px':px,'required':True,'uri':None,
             'alt':'OneShell' if role=='logo' else 'iKant','visibility':'NOT_ATTESTED'}
        if not view['identity']['new_image_attempt_eligible']: reason='UNCERTAIN_EFFECT_RECONCILE'
        elif rights.get(role) is not True: reason='RIGHTS_NOT_OBSERVED'
        elif local_reference_only:
            name,blob,digest,size,_=brand.SPECS[role]
            exact={'repository':brand.REPOSITORY,'path':'assets/branding/'+name,'blob':blob,'size':size,'head':head}
            if 'all' in denied or 'html_data_uri' in denied: reason='LOCAL_REFERENCE_DENIED'
            elif type(assets.get(role)) is not bytes or not brand.checked(role,assets[role]) or metadata.get(role)!=exact: reason='LOCAL_REFERENCE_BYTES_OR_LOCK_INVALID'
            else: row['local_embedded']=True;reason='LOCAL_CANONICAL_REFERENCE_CANDIDATE'
        else:
            fresh=view['voice_mode']=='NEW_ADMITTED'
            selection=plan(role,head=head,trusted_head=trusted_head,admitted_a=fresh,
               idle_identity=role=='voice' and not fresh,local_bytes=assets.get(role),
               capabilities=['pinned_public_url'] if eligible else [],denied=denied,
               public_fetch_allowed=public_fetch_allowed,metadata=metadata.get(role),
               surface=surface,configuration=configuration,adapters={'pinned_public_url':'raw-markdown'},observations=observations)
            if selection['method']=='PINNED_PUBLIC_URL':
                row['uri']=selection['uri'];reason='RAW_PUBLIC_CANDIDATE'
            else: reason=selection.get('reason','NO_ELIGIBLE_RENDERER')
        roles.append(dict(row,reason=reason))
    # Copy the complete typed view. No independent replacement of A/B/receipts.
    return {'schema':'ikant-oneshell-frame/3.1','frame_id':frame_id,'head':head,
            'surface':surface,'configuration':configuration,'view':view,'roles':roles,
            'layout':{'frame_count':1,'order':view['order'],'header':'COMPACT_ROW','A':'PERMANENT_IDENTITY_ROW',
                      'host_px':28,'next_columns':3,'next_rows':2,'disclosure':'READ_ONLY'},
            'route_assurance':('OBSERVED_ADAPTER_CANDIDATE' if eligible and adapter_observed else
              'UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT' if eligible else 'NO_PUBLIC_REFERENCE_ATTEMPT'),
            'authority':0,'new_turn':False,'native_visibility':'NOT_ATTESTED'}


def author_v31_frame(field, *, emit, draft=None, **scope):
    """Consume the semantic and transport contract once. No retry on uncertainty.

    emit is the actual supported Host adapter; its return is not a pixel witness.
    The recipe is immutable in transit (canonical hash before callback).
    Candidate configuration 1.0.135-mna requires the actual serialized draft;
    legacy configurations keep their existing callback ABI.
    """
    if not callable(emit): raise ValueError('V31_AUTHOR_INVALID')
    from copy import deepcopy
    recipe=prepare_v31_frame(field,**scope); digest=_bridge_hash(recipe)
    if recipe['configuration'] in ('1.0.136-lara2','1.0.136-whr1'):raise ValueError('ADAPTIVE_CONTROLLED_BOUNDARY_REQUIRED')
    if recipe['configuration'] in ('1.0.135-mna','1.0.136-lara'):
        return mna_publish_v31(recipe,expected_recipe_sha256=digest,draft=draft,publish=emit)
    if draft is not None: raise ValueError('MNA_CONFIGURATION_REQUIRED')
    # An uncertain effect blocks new image attempts, not truthful reconciliation text.
    try: accepted=emit(deepcopy(recipe)) is True
    except Exception: accepted=False
    return {'status':'AUTHOR_CALL_RETURNED_NO_CAPTURE' if accepted else 'AUTHOR_CALL_UNCERTAIN',
            'disposition':'NO_RETRY' if accepted else 'RECONCILE_NO_RETRY',
            'frame_id':recipe['frame_id'],'recipe_sha256':digest,
            'required_roles':[r['role'] for r in recipe['roles']],
            'selected_roles':[r['role'] for r in recipe['roles'] if r['uri']],
            'missing_roles':[r['role'] for r in recipe['roles'] if not r['uri']],
            'authority':0,'new_turn':False,'capture':'AUTHOR_SOURCE_NOT_OBSERVED','native_visibility':'NOT_ATTESTED'}


def audit_v31_capture(field, *, capture=None, **scope):
    """Compare a separately supplied captured recipe, not independently observed pixels."""
    target=prepare_v31_frame(field,**scope); digest=_bridge_hash(target)
    matched=False
    if capture is not None:
        try: matched=type(capture) is dict and _bridge_hash(capture)==digest
        except (ValueError,TypeError): pass
    selected=sum(bool(row['uri']) for row in target['roles'])
    status=('AUTHOR_SOURCE_NOT_OBSERVED' if capture is None else 'AUTHOR_SOURCE_MISMATCH' if not matched else
            'NO_RAW_SELECTED' if not selected else 'PARTIAL_RAW_CAPTURE_SOURCE_ONLY' if selected<2 else 'MATCHED_CAPTURE_SOURCE_ONLY')
    return {'status':status,'raw_coverage':f'{selected}/2',
            'matched':matched,'recipe_sha256':digest,'native_visibility':'NOT_ATTESTED',
            'authority':0,'new_turn':False}


# MNA/1 candidate: a controlled publisher must consume the exact prepared
# v31 source, not a second discretionary Host composition. This boundary is
# optional for legacy callers; it does not install a ChatGPT publishing hook.
def mna_publish_v31(recipe, *, expected_recipe_sha256, draft, publish):
    """Guard the actual serialized adapter input before its one publication call.

    recipe and digest must come from the original authenticated pending frame;
    draft must be the actual adapter input, not a post-hoc recipe echo. The
    supported publisher must consume these exact immutable bytes. A callback
    acknowledgement is not proof of client rendering or independent evidence.
    No grant, network, state change, cognitive dispatch or automatic retry.
    A degraded textual response remains available outside this native gate.
    """
    result={'authority':0,'new_turn':False,'effect':'NONE',
            'native_visibility':'NOT_ATTESTED','publication_called':False}
    if type(recipe) is not dict or not callable(publish) or type(draft) is not bytes:
        return dict(result,status='MNA_INPUT_INVALID')
    try:
        source=json.dumps(recipe,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode('utf-8')
    except (ValueError,TypeError,UnicodeError):
        return dict(result,status='MNA_INPUT_INVALID')
    if brand.hashlib.sha256(source).hexdigest()!=expected_recipe_sha256:
        return dict(result,status='MNA_RECIPE_BINDING_MISMATCH')
    if recipe.get('configuration') in ('1.0.136-lara2','1.0.136-whr1'):return dict(result,status='ADAPTIVE_CONTROLLED_BOUNDARY_REQUIRED')
    roles=recipe.get('roles'); view=recipe.get('view'); layout=recipe.get('layout')
    if (recipe.get('schema')!='ikant-oneshell-frame/3.1' or
        type(recipe.get('authority')) is not int or recipe['authority']!=0 or
        recipe.get('new_turn') is not False or recipe.get('native_visibility')!='NOT_ATTESTED' or
        type(view) is not dict or type(layout) is not dict or
        type(view.get('identity')) is not dict or
        type(view.get('frame_count')) is not int or view['frame_count']!=1 or
        type(layout.get('frame_count')) is not int or layout['frame_count']!=1 or
        view.get('order')!=list(_RAW_SLOTS) or layout.get('order')!=list(_RAW_SLOTS) or
        type(roles) is not list or len(roles)!=2 or any(type(r) is not dict for r in roles) or
        [r.get('role') for r in roles]!=['logo','voice'] or
        not brand.valid_pin(recipe.get('head'),recipe.get('head'))):
        return dict(result,status='MNA_RECIPE_INVALID')
    if view.get('identity',{}).get('new_image_attempt_eligible') is not True:
        return dict(result,status='MNA_RECONCILE_FIRST')
    selected=0
    for r,anchor,px in zip(roles,('R0_HEADER','R2_A_IDENTITY'),(34,46)):
        uri=f'https://raw.githubusercontent.com/{brand.REPOSITORY}/{recipe["head"]}/assets/branding/{brand.SPECS[r["role"]][0]}'
        if r.get('required') is not True or r.get('placement')!=anchor or r.get('display_px')!=px:
            return dict(result,status='MNA_RECIPE_INVALID')
        if r.get('uri') is None:
            if not isinstance(r.get('reason'),str) or not r['reason'] or r['reason']=='RAW_PUBLIC_CANDIDATE':
                return dict(result,status='MNA_RECIPE_INVALID')
            continue
        if r['uri']!=uri or r.get('reason')!='RAW_PUBLIC_CANDIDATE':
            return dict(result,status='MNA_RECIPE_INVALID')
        selected+=1
    if draft!=source:
        return dict(result,status='MNA_AUTHORING_MISMATCH')
    # Never suppress one eligible role just because its peer is unavailable.
    # With neither selected, use the existing truthful textual fallback.
    if selected==0:
        return dict(result,status='MNA_DEGRADED_REQUIRED')
    # The exact validated bytes, not a mutable recipe or a new composition,
    # cross the publication boundary. No fallback or second call here.
    try: acknowledged=publish(draft) is True
    except Exception: acknowledged=False
    return dict(result,status=(('MNA_CALL_RETURNED_NO_CAPTURE' if selected==2 else 'MNA_DEGRADED_CALL_RETURNED_NO_CAPTURE') if acknowledged else 'MNA_CALL_UNCERTAIN'),
                selected_roles=selected,publication_called=True,effect='DISPLAY_ONLY',disposition='NO_RETRY' if acknowledged else 'RECONCILE_NO_RETRY',
                recipe_sha256=expected_recipe_sha256)


# Native manifestation boundary: a captured recipe is not a captured client.
def audit_native_manifestation(recipe, capture=None):
    """Compare a normalized target capture, not observer identity or real pixels.

    Call only on the exact prepared v31 recipe; the caller must independently
    acquire the client observation. No network, grants, retries or effects.
    Even a matching capture does not attest native visibility or acceptance.
    """
    result={'status':'NATIVE_CAPTURE_NOT_OBSERVED','native_visibility':'NOT_ATTESTED',
            'authority':0,'new_turn':False,'effect':'NONE','recovery':'NO_RETRY'}
    if capture is None:return result
    roles=recipe['roles']; head=recipe['head']
    binding={k:recipe[k] for k in ('head','frame_id','surface','configuration')}
    binding['recipe_sha256']=_bridge_hash(recipe)
    if (type(capture) is not dict or set(capture)!={'binding','channel','frame_count','order','images','overflow'} or
        capture['binding']!=binding or capture['channel']!='NATIVE_CLIENT_CAPTURE'):
        return dict(result,status='NATIVE_CAPTURE_SCOPE_MISMATCH')
    if (type(capture['frame_count']) is not int or capture['frame_count']!=1 or
        capture['order']!=list(_RAW_SLOTS) or capture['overflow'] is not False):
        return dict(result,status='NATIVE_FRAME_MISMATCH')
    if [r['role'] for r in roles]!=['logo','voice'] or any(not r['uri'] for r in roles):
        return dict(result,status='NATIVE_TRANSPORT_NOT_QUALIFIED')
    images=capture['images']
    if type(images) is not list or len(images)!=2 or any(type(i) is not dict for i in images):
        return dict(result,status='NATIVE_ROLE_COUNT_MISMATCH')
    for r,o in zip(roles,images):
        role=r['role']; name,blob,digest,size,dim=brand.SPECS[role]
        anchor,px={'logo':('R0_HEADER',34),'voice':('R2_A_IDENTITY',46)}[role]
        uri=f'https://raw.githubusercontent.com/{brand.REPOSITORY}/{head}/assets/branding/{name}'
        if r['uri']!=uri or (r['placement'],r['display_px'])!=(anchor,px):
            return dict(result,status='NATIVE_TRANSPORT_NOT_QUALIFIED')
        if set(o)!={'role','anchor','uri','sha256','natural','geometry','loaded','visible','alt_fallback','first','inside'} or (o['role'],o['anchor'],o['uri'])!=(role,anchor,uri):
            return dict(result,status='NATIVE_ROLE_OR_TRANSPORT_MISMATCH')
        if o['loaded'] is not True or o['visible'] is not True or o['alt_fallback'] is not False:
            return dict(result,status='NATIVE_IMAGE_NOT_VISIBLE')
        if o['sha256']!=digest or o['natural']!=list(dim):
            return dict(result,status='NATIVE_IMAGE_BYTES_MISMATCH')
        if o['geometry']!=[px,px] or o['first'] is not True or o['inside'] is not True:
            return dict(result,status='NATIVE_PLACEMENT_MISMATCH')
    return dict(result,status='NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED')


# LARA/1: pre-publication feedback, never a renderer or a permission issuer.
LARA_RECOVERABLE = frozenset(('RIGHTS_NOT_OBSERVED','NO_ELIGIBLE_RENDERER'))

def lara_scope_valid(scope):
    return (type(scope) is dict and set(scope)=={'rights','public_fetch_allowed','public_attempt_authorized','denial_observed'}
            and type(scope['rights']) is dict and set(scope['rights'])==set(brand.SPECS)
            and all(type(v) is bool for v in (*scope['rights'].values(),scope['public_fetch_allowed'],scope['public_attempt_authorized'],scope['denial_observed'])))

def lara_feedback(recipe, scope, *, blocked, adopted, used):
    """An exact missing-predicate vector, not a permission or a visibility receipt."""
    if not lara_scope_valid(scope):raise ValueError('LARA_SCOPE_INVALID')
    rows=recipe['roles']
    predicates=[f'rights.{r}' for r in ('logo','voice') if not scope['rights'][r]]
    predicates += [k for k in ('public_fetch_allowed','public_attempt_authorized') if not scope[k]]
    missing=[{'role':r['role'],'reason':r['reason']} for r in rows if not r['uri']]
    recoverable=bool(missing) and all(r['reason'] in LARA_RECOVERABLE for r in missing)
    eligible=not (blocked or adopted or used or scope['denial_observed']) and recoverable
    return {'schema':'ikant-lara-feedback/1','missing':missing,'missing_predicates':predicates,'repair_eligible':eligible,
            'next':'REOBSERVE_SCOPE_BEFORE_PUBLICATION' if eligible else 'KEEP_FRAME_OR_RECONCILE',
            'authority':0,'native_visibility':'NOT_ATTESTED'}

def lara_scope_progress(old,new):
    if not lara_scope_valid(old) or not lara_scope_valid(new) or old['denial_observed'] or new['denial_observed']:return False
    def bits(s):return (*[s['rights'][r] for r in ('logo','voice')],s['public_fetch_allowed'],s['public_attempt_authorized'])
    a,b=bits(old),bits(new)
    return a!=b and all(not x or y for x,y in zip(a,b))

def lara_accept_repair(old,new):
    """Only a strict gain in canonical anchors; all other frame semantics frozen.
    Both recipes must be generated by the existing authenticated v31 owner.
    """
    if old.get('configuration')!='1.0.136-lara' or new.get('configuration')!='1.0.136-lara' or new.get('route_assurance')!='UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT':return False
    if {k:v for k,v in old.items() if k not in ('roles','route_assurance')}!={k:v for k,v in new.items() if k not in ('roles','route_assurance')}:return False
    a,b=old['roles'],new['roles']
    if [r['role'] for r in a]!=['logo','voice'] or [r['role'] for r in b]!=['logo','voice']:return False
    gained=False
    for x,y in zip(a,b):
        if {k:v for k,v in x.items() if k not in ('uri','reason')}!={k:v for k,v in y.items() if k not in ('uri','reason')}:return False
        if x['uri']:
            if x!=y:return False
        elif y['uri']:
            expected=f"https://raw.githubusercontent.com/{brand.REPOSITORY}/{old['head']}/assets/branding/{brand.SPECS[x['role']][0]}"
            if x['reason'] not in LARA_RECOVERABLE or y['uri']!=expected or y['reason']!='RAW_PUBLIC_CANDIDATE':return False
            gained=True
        elif x['reason'] not in LARA_RECOVERABLE or y['reason'] not in LARA_RECOVERABLE:return False
    return gained
# LARA/2: separate acquisition, transport, composition and longitudinal feedback.
# A caller observation is not authentication of a native adapter or a grant.
ADAPTIVE_PROFILE='1.0.136-lara2'
ADAPTIVE_METHODS=('pinned_public_url','native_bytes','project_image_source')
ADAPTIVE_ROLES=('logo','voice')

def adaptive_acquire(role, readers):
    """Ordered read-only source callbacks, each once, with explicit scoped access.
    None means unavailable; corrupt bytes stop, never silently substitute.
    The verified ZIP reader is the only one provided by the local carrier.
    """
    if role not in ADAPTIVE_ROLES or type(readers) is not dict or not set(readers)<=set(('project','zip','git')):raise ValueError('ADAPTIVE_SOURCE_INVALID')
    for source in ('project','zip','git'):
        if source not in readers:continue
        allowed,read=readers[source]
        if allowed is not True:continue
        if not callable(read):raise ValueError('ADAPTIVE_SOURCE_INVALID')
        data=read()
        if data is None:continue
        if type(data) is not bytes or not brand.checked(role,data):raise ValueError('ADAPTIVE_SOURCE_CORRUPT')
        return source,data
    return None,None

def adaptive_scope_valid(scope):
    if type(scope) is not dict or set(scope)!={'rights','public_fetch_allowed','public_attempt_authorized','denial_observed','alternatives','refuted'}:return False
    if not lara_scope_valid({k:v for k,v in scope.items() if k not in ('alternatives','refuted')}):return False
    def token(s):return type(s) is str and 0<len(s)<=128 and all(c.isascii() and (c.isalnum() or c in '_.:-') for c in s)
    def hex64(s):return type(s) is str and len(s)==64 and all(c in '0123456789abcdef' for c in s)
    if type(scope['alternatives']) is not list or len(scope['alternatives'])>4:return False
    keys={'role','method','adapter','head','surface','configuration','asset_sha256','evidence_sha256','handle','authorized','qualification_observed'}
    seen=set()
    for e in scope['alternatives']:
        if type(e) is not dict or set(e)!=keys or e['role'] not in ADAPTIVE_ROLES or e['method'] not in ADAPTIVE_METHODS[1:] or not all(token(e[k]) for k in ('adapter','head','surface','configuration','handle')) or not all(hex64(e[k]) for k in ('asset_sha256','evidence_sha256')) or e['authorized'] is not True or e['qualification_observed'] is not True:return False
        key=(e['role'],e['method'])
        if key in seen:return False
        seen.add(key)
    if type(scope['refuted']) is not list or len(scope['refuted'])>12:return False
    for e in scope['refuted']:
        if type(e) is not dict or set(e)!={'role','adapter','head','surface','configuration','evidence_sha256','outcome'} or e['role'] not in (*ADAPTIVE_ROLES,'all') or not all(token(e[k]) for k in ('adapter','head','surface','configuration')) or not hex64(e['evidence_sha256']) or e['outcome']!='PREFLIGHT_UNAVAILABLE':return False
    return True

def adaptive_refutations(binding,scope):
    if not adaptive_scope_valid(scope):raise ValueError('ADAPTIVE_SCOPE_INVALID')
    if any((e['head'],e['surface'],e['configuration'])!=(binding['head'],binding['surface'],binding['configuration']) for e in scope['refuted']):raise ValueError('ADAPTIVE_REFUTATION_SCOPE_MISMATCH')
    return {(e['role'],e['adapter']) for e in scope['refuted']}

def adaptive_candidates(recipe,scope,assets,metadata,*,blocked=False,refuted=()):
    """A finite catalogue. RAW requires its own observed permissions. Other
    routes require explicit current scope, exact original and adapter binding.
    No URL is synthesized for a native handle; no actual native hook is assumed.
    """
    if not adaptive_scope_valid(scope) or recipe.get('configuration')!=ADAPTIVE_PROFILE:raise ValueError('ADAPTIVE_SCOPE_INVALID')
    if not brand.valid_pin(recipe.get('head'),recipe.get('head')):raise ValueError('ADAPTIVE_PIN_INVALID')
    fences=set(refuted)|adaptive_refutations(recipe,scope)
    result={r:[] for r in ADAPTIVE_ROLES}
    if blocked or scope['denial_observed'] or recipe['view']['identity']['new_image_attempt_eligible'] is not True:return result
    for role in ADAPTIVE_ROLES:
        if scope['rights'][role] is not True:continue
        name,blob,digest,size,_=brand.SPECS[role]
        exact={'repository':brand.REPOSITORY,'path':'assets/branding/'+name,'blob':blob,'size':size,'head':recipe['head']}
        if metadata.get(role)!=exact or type(assets.get(role)) is not bytes or not brand.checked(role,assets[role]):continue
        def allowed(adapter):return (role,adapter) not in fences and ('all',adapter) not in fences
        def row(method,adapter,uri=None,handle=None,evidence=None):return {'method':method,'adapter':adapter,'uri':uri,'handle':handle,'sha256':digest,'evidence_sha256':evidence}
        if scope['public_fetch_allowed'] and scope['public_attempt_authorized'] and allowed('raw-markdown'):
            result[role].append(row('pinned_public_url','raw-markdown',uri=f'https://raw.githubusercontent.com/{brand.REPOSITORY}/{recipe["head"]}/assets/branding/{name}'))
        for method in ADAPTIVE_METHODS[1:]:
            for e in scope['alternatives']:
                if (e['role'],e['method'],e['head'],e['surface'],e['configuration'],e['asset_sha256'])!=(role,method,recipe['head'],recipe['surface'],recipe['configuration'],digest):continue
                if allowed(e['adapter']):result[role].append(row(method,e['adapter'],handle=e['handle'],evidence=e['evidence_sha256']))
    return result

def adaptive_route_identity(transport):
    # The plan retains the selection-time evidence digest. A new valid
    # observation of the same route is not a new identity or a grant.
    return tuple(transport[k] for k in ('method','adapter','uri','handle','sha256'))

def adaptive_adoption(recipe, candidates, previous=None, *, refuted=(), used=()):
    """Strict progress: retain an eligible peer; switch/drop only a route
    explicitly refuted before egress. Never reuse a method in this frame.
    No loss of rights is interpreted as a route failure or permission.
    """
    anchors=[];fences=set(refuted);used=set(used)
    for i,role in enumerate(ADAPTIVE_ROLES):
        choices=candidates[role];old=previous['anchors'][i]['transport'] if previous else None
        retained=old is not None and any(adaptive_route_identity(old)==adaptive_route_identity(t) for t in choices)
        if old is not None and not retained:
            if (role,old['adapter']) not in fences and ('all',old['adapter']) not in fences:raise ValueError('ADAPTIVE_RETAINED_ROUTE_LOST')
        available=[t for t in choices if (role,t['method']) not in used]
        selected=old if retained else (available[0] if available else None)
        anchors.append({'role':role,'anchor':('R0_HEADER','R2_A_IDENTITY')[i],'display_px':(34,46)[i],'transport':selected,'markdown':f"![{('OneShell','iKant')[i]}]({selected['uri']})" if selected and selected['method']=='pinned_public_url' else None})
    body={'schema':'ikant-lara-adoption/2','base_recipe_sha256':_bridge_hash(recipe),'anchors':anchors,'order':list(_RAW_SLOTS),'frame_count':1}
    return dict(body,plan_sha256=_bridge_hash(body))

def adaptive_gain(old,new,refuted=()):
    fences=set(refuted);progress=False
    for a,b in zip(old['anchors'],new['anchors']):
        if a==b:continue
        t=a['transport'];role=a['role']
        if t is not None and (role,t['adapter']) not in fences and ('all',t['adapter']) not in fences:return False
        progress=True
    return progress

def adaptive_used(adoption):
    return {(a['role'],a['transport']['method']) for a in adoption['anchors'] if a['transport'] is not None}

def adaptive_publisher(recipe, adoption, *, expected_plan_sha256, assets, reserve, publish):
    """Controlled egress only. The caller must own the actual adapter boundary
    and reserve once against the live carrier pending frame after adoption.
    A factory instance is not a frame-wide lock. The trusted adapter must
    wire reserve to the actual same-pin carrier; this is not a native hook.
    The callback receives exact input and immutable canonical original bytes.
    """
    if not callable(reserve) or not callable(publish) or adoption.get('plan_sha256')!=expected_plan_sha256 or _bridge_hash({k:v for k,v in adoption.items() if k!='plan_sha256'})!=expected_plan_sha256 or adoption.get('base_recipe_sha256')!=_bridge_hash(recipe):raise ValueError('ADAPTIVE_BINDING_INVALID')
    if recipe.get('configuration')!=ADAPTIVE_PROFILE or recipe.get('schema')!='ikant-oneshell-frame/3.1' or type(recipe.get('authority')) is not int or recipe['authority']!=0 or recipe.get('new_turn') is not False or recipe.get('native_visibility')!='NOT_ATTESTED' or recipe['view'].get('order')!=list(_RAW_SLOTS) or recipe['layout'].get('order')!=list(_RAW_SLOTS) or type(recipe['view'].get('frame_count')) is not int or recipe['view']['frame_count']!=1 or type(recipe['layout'].get('frame_count')) is not int or recipe['layout']['frame_count']!=1:raise ValueError('ADAPTIVE_BINDING_INVALID')
    if recipe['view']['identity']['new_image_attempt_eligible'] is not True:raise ValueError('ADAPTIVE_RECONCILE_FIRST')
    if adoption.get('schema')!='ikant-lara-adoption/2' or adoption.get('order')!=list(_RAW_SLOTS) or type(adoption.get('frame_count')) is not int or adoption.get('frame_count')!=1 or [a['role'] for a in adoption['anchors']]!=list(ADAPTIVE_ROLES):raise ValueError('ADAPTIVE_BINDING_INVALID')
    originals=[]
    for i,a in enumerate(adoption['anchors']):
        if (a['anchor'],a['display_px'])!=(('R0_HEADER',34),('R2_A_IDENTITY',46))[i]:raise ValueError('ADAPTIVE_BINDING_INVALID')
        t=a['transport'];role=a['role']
        if t:
            if type(t) is not dict or set(t)!={'method','adapter','uri','handle','sha256','evidence_sha256'}:raise ValueError('ADAPTIVE_ASSET_INVALID')
            data=assets.get(role)
            if type(data) is not bytes or not brand.checked(role,data) or t['sha256']!=brand.SPECS[role][2] or t['method'] not in ADAPTIVE_METHODS:raise ValueError('ADAPTIVE_ASSET_INVALID')
            if t['method']=='pinned_public_url':
                uri=f'https://raw.githubusercontent.com/{brand.REPOSITORY}/{recipe["head"]}/assets/branding/{brand.SPECS[role][0]}'
                if t['uri']!=uri or a['markdown']!=f"![{('OneShell','iKant')[i]}]({uri})" or t['handle'] is not None or t['evidence_sha256'] is not None:raise ValueError('ADAPTIVE_ASSET_INVALID')
            elif t['uri'] is not None or a['markdown'] is not None or not t['handle'] or not t['evidence_sha256']:raise ValueError('ADAPTIVE_ASSET_INVALID')
            originals.append((role,data))
        elif a['markdown'] is not None:raise ValueError('ADAPTIVE_ASSET_INVALID')
    exact=json.dumps({'recipe':recipe,'adoption':adoption},ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
    attempts=0;retired=False
    def submit(draft):
        nonlocal attempts,retired
        if retired:return 'ADAPTIVE_RETIRED'
        attempts+=1
        if type(draft) is not bytes or draft!=exact:
            if attempts>=2:retired=True
            return 'ADAPTIVE_DRAFT_MISMATCH'
        retired=True
        if not originals:return 'ADAPTIVE_DEGRADED_REQUIRED'
        # Reserve before effects; refusal, lost response or exception never
        # permits a callback. The carrier serializes reservations across factories.
        try:receipt=reserve(expected_plan_sha256)
        except Exception:return 'ADAPTIVE_RESERVATION_UNCERTAIN'
        if type(receipt) is not dict or any(receipt.get(k)!=v for k,v in {
            'status':'ADAPTIVE_PUBLICATION_RESERVED','frame_id':recipe['frame_id'],
            'recipe_sha256':adoption['base_recipe_sha256'],'plan_sha256':expected_plan_sha256}.items()):
            return 'ADAPTIVE_RESERVATION_REFUSED'
        try:return 'ADAPTIVE_CALL_RETURNED_NO_CAPTURE' if publish(draft,tuple(originals)) is True else 'ADAPTIVE_CALL_UNCERTAIN'
        except Exception:return 'ADAPTIVE_CALL_UNCERTAIN'
    return submit
def adaptive_capture(recipe,adoption,capture):
    """Normalized content comparator only; caller/observer authenticity external."""
    if capture is None:return 'NATIVE_CAPTURE_NOT_OBSERVED'
    binding={k:recipe[k] for k in ('head','frame_id','surface','configuration')}
    binding.update(recipe_sha256=_bridge_hash(recipe),plan_sha256=adoption['plan_sha256'])
    if type(capture) is not dict or set(capture)!={'binding','channel','frame_count','order','images','overflow'} or capture['binding']!=binding or capture['channel']!='NATIVE_CLIENT_CAPTURE' or type(capture['frame_count']) is not int or capture['frame_count']!=1 or capture['order']!=list(_RAW_SLOTS) or capture['overflow'] is not False:return 'ADAPTIVE_CAPTURE_SCOPE_MISMATCH'
    selected=[a for a in adoption['anchors'] if a['transport'] is not None]
    if type(capture['images']) is not list or len(capture['images'])!=len(selected):return 'ADAPTIVE_CAPTURE_INCOMPLETE'
    for a,o in zip(selected,capture['images']):
        expected={'role':a['role'],'anchor':a['anchor'],'transport':a['transport'],'natural':list(brand.SPECS[a['role']][4]),'geometry':[a['display_px']]*2,'loaded':True,'visible':True,'alt_fallback':False,'first':True,'inside':True}
        if type(o) is not dict or _bridge_hash(o)!=_bridge_hash(expected):return 'ADAPTIVE_CAPTURE_CONTENT_REFUTED'
    return ('NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED' if len(selected)==2 else
            'ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED' if selected else
            'ADAPTIVE_NO_SELECTED_CAPTURE_OBSERVER_UNATTESTED')

# WHR/1: declarative outcome projection. The old LARA/AXON profile is unchanged.
WHR_PROFILE='1.0.136-whr1'
WHR_MATCHES=('WHR_FULL_MATCH_OBSERVER_UNATTESTED','WHR_PARTIAL_MATCH_OBSERVER_UNATTESTED','WHR_NO_SELECTED_OBSERVER_UNATTESTED')

def whr_what(recipe, session, assets, metadata):
    """Immutable desired semantics. No surface, adapter, transport or grant."""
    from copy import deepcopy
    v=recipe['view'];layout=recipe['layout']
    if recipe['configuration']!=WHR_PROFILE or recipe['schema']!='ikant-oneshell-frame/3.1' or type(recipe['authority']) is not int or recipe['authority']!=0 or recipe['new_turn'] is not False or recipe['native_visibility']!='NOT_ATTESTED' or not brand.valid_pin(recipe['head'],recipe['head']) or not _bridge_token(session) or v['order']!=list(_RAW_SLOTS) or layout['order']!=list(_RAW_SLOTS) or type(v['frame_count']) is not int or v['frame_count']!=1 or type(layout['frame_count']) is not int or layout['frame_count']!=1:
        raise ValueError('WHR_RECIPE_INVALID')
    roles=[]
    for role,anchor,px in (('logo','R0_HEADER',34),('voice','R2_A_IDENTITY',46)):
        name,blob,digest,size,dim=brand.SPECS[role]
        if type(assets.get(role)) is not bytes or not brand.checked(role,assets[role]) or metadata.get(role)!={'repository':brand.REPOSITORY,'path':'assets/branding/'+name,'blob':blob,'size':size,'head':recipe['head']}:
            raise ValueError('WHR_ORIGINAL_INVALID')
        roles.append(dict(role=role,anchor=anchor,display_px=px,asset_sha256=digest,asset_blob=blob,natural=list(dim),required=True))
    return deepcopy(dict(schema='ikant-whr-what/1',head=recipe['head'],session=session,frame_id=recipe['frame_id'],view=v,layout=layout,roles=roles,authority=0))

def whr_binding(what, surface):
    return {**{k:what[k] for k in ('head','session','frame_id')},'surface':surface,'configuration':WHR_PROFILE}

def whr_route_id(offer):
    # Evidence may renew; a change of route, asset or exposure is not renewal.
    return _bridge_hash({k:v for k,v in offer.items() if k not in ('evidence_sha256','qualification_observed')})

_WHR_LOCAL_ROOT=pathlib.Path('/mnt/data')

def _whr_local_uri(head,role):
    return 'sandbox:/mnt/data/ikant-brand-'+head+'/'+brand.SPECS[role][0]

def _whr_local_original(head,role):
    """Bounded readback of an original, never a writer or a permission."""
    import os,stat
    if role not in brand.SPECS or not brand.valid_pin(head,head):return False
    try:
        flags=os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW
        root=os.open(_WHR_LOCAL_ROOT,flags)
        try:
            folder=os.open('ikant-brand-'+head,flags,dir_fd=root)
            try:
                fd=os.open(brand.SPECS[role][0],os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=folder)
                with os.fdopen(fd,'rb') as f:
                    st=os.fstat(f.fileno());size=brand.SPECS[role][3]
                    return stat.S_ISREG(st.st_mode) and st.st_size==size and brand.checked(role,f.read(size+1))
            finally:os.close(folder)
        finally:os.close(root)
    except (OSError,AttributeError):return False

def whr_scope(scope,binding):
    """Validate observations, not the truth of caller declarations or grants."""
    def token(s):return type(s) is str and 0<len(s)<=128 and all(c.isascii() and (c.isalnum() or c in '_.:-') for c in s)
    def hex64(s):return type(s) is str and len(s)==64 and all(c in '0123456789abcdef' for c in s)
    base=('rights','public_fetch_allowed','public_attempt_authorized','denial_observed')
    if type(scope) is not dict or set(scope)!=set(base)|{'binding','offers','refuted'} or scope['binding']!=binding or not lara_scope_valid({k:scope[k] for k in base}) or type(scope['offers']) is not list or len(scope['offers'])>12 or type(scope['refuted']) is not list or len(scope['refuted'])>12:raise ValueError('WHR_SCOPE_INVALID')
    offers={};fences=set()
    for e in scope['offers']:
        if type(e) is not dict or set(e)!={'role','method','adapter','handle','asset_sha256','evidence_sha256','qualification_observed','exposure'} or e['role'] not in ADAPTIVE_ROLES or not all(token(e[k]) for k in ('method','adapter')) or not hex64(e['asset_sha256']) or not hex64(e['evidence_sha256']) or type(e['qualification_observed']) is not bool or e['method']!='pinned_public_url' and e['qualification_observed'] is not True or e['exposure'] not in ('local_or_native','public_original_only'):raise ValueError('WHR_OFFER_INVALID')
        if e['method']=='pinned_public_url':
            uri=f'https://raw.githubusercontent.com/{brand.REPOSITORY}/{binding["head"]}/assets/branding/{brand.SPECS[e["role"]][0]}'
            if e['handle']!=uri or e['exposure']!='public_original_only':raise ValueError('WHR_OFFER_INVALID')
        elif e['method']=='verified_local_reference':
            if e['handle']!=_whr_local_uri(binding['head'],e['role']) or e['adapter']!='sandbox-markdown' or e['exposure']!='local_or_native':raise ValueError('WHR_OFFER_INVALID')
        elif not token(e['handle']):raise ValueError('WHR_OFFER_INVALID')
        key=whr_route_id(e)
        if key in offers:raise ValueError('WHR_DUPLICATE_OFFER')
        offers[key]=e
    for e in scope['refuted']:
        if type(e) is not dict or set(e)!={'role','adapter','evidence_sha256','outcome'} or e['role'] not in (*ADAPTIVE_ROLES,'all') or not token(e['adapter']) or not hex64(e['evidence_sha256']) or e['outcome']!='PREFLIGHT_UNAVAILABLE':raise ValueError('WHR_NEGATIVE_INVALID')
        fences.add((e['role'],e['adapter']))
    return offers,fences

def whr_public_identity_only(what):
    """Narrow projection of observed cognitive uncertainty; never a grant."""
    v=what['view']
    if not (v.get('phase')=='NO_NEW_A' and v.get('A')=='' and v.get('A_sha256') is None
            and v.get('voice_mode')=='IDLE_IDENTITY' and v.get('identity',{}).get('new_image_attempt_eligible') is False
            and v.get('NEXT',{}).get('gate')=='reconcile_same_id' and v.get('NEXT',{}).get('pending_original_retained') is True
            and v.get('source_head')==what['head']):
        return False
    facts={a['id']:a['value'] for a in v.get('PROVA',{}).get('atoms',[])}
    return (facts.get('HOST.phase')=='UNRESOLVED' and facts.get('HOST.source_head')==what['head']
            and facts.get('HOST.pending') is True and facts.get('HOST.child_alive') is True
            and facts.get('HOST.journal_readback')=='MATCHED_LOCAL_READBACK'
            and all(facts.get('HOST.'+k) is False for k in ('failed','reconciling','diary_control_pending','delivery_gap')))


def _whr_identity_safe(what):
    return (what['view']['identity']['new_image_attempt_eligible'] is True and not what['view'].get('NEXT',{}).get('pending_original_retained',False)) or whr_public_identity_only(what)


def whr_how(what,scope,choices,*,surface,blocked=False,fences=()):
    """Host chooses any qualified current offer, never a catalogue priority.
    A selected offer is not an independent authorization or proof of rendering.
    """
    from copy import deepcopy
    binding=whr_binding(what,surface);offers,negative=whr_scope(scope,binding);negative.update(fences)
    if type(choices) is not dict or set(choices)!=set(ADAPTIVE_ROLES):raise ValueError('WHR_CHOICES_INVALID')
    selected={};identity_only=whr_public_identity_only(what);safe=not blocked and not scope['denial_observed'] and _whr_identity_safe(what)
    for role in ADAPTIVE_ROLES:
        eligible={k:e for k,e in offers.items() if safe and (not identity_only or e['method']=='pinned_public_url') and scope['rights'][role] is True and e['role']==role and e['asset_sha256']==brand.SPECS[role][2] and (role,e['adapter']) not in negative and ('all',e['adapter']) not in negative and (e['exposure']=='local_or_native' or scope['public_fetch_allowed'] and scope['public_attempt_authorized']) and (e['method']!='verified_local_reference' or _whr_local_original(what['head'],role))}
        key=choices[role]
        if key is None:
            if eligible:raise ValueError('WHR_ELIGIBLE_PEER_OMITTED')
            selected[role]=None
        elif type(key) is not str or key not in eligible:raise ValueError('WHR_METHOD_NOT_ELIGIBLE')
        else:selected[role]=eligible[key]
    return deepcopy(dict(schema='ikant-whr-how/1',what_sha256=_bridge_hash(what),binding=binding,choices=choices,selected=selected))

def whr_same_how(old,new):
    return old['what_sha256']==new['what_sha256'] and old['binding']==new['binding'] and old['choices']==new['choices'] and all((a is None and b is None) or (a is not None and b is not None and whr_route_id(a)==whr_route_id(b)) for a,b in ((old['selected'][r],new['selected'][r]) for r in ADAPTIVE_ROLES))

# G2 capture is a measured geometry extension, not a new grant/profile or native observer.
WHR_G2_MATCHES=('WHR_G2_FULL_MATCH_OBSERVER_UNATTESTED','WHR_G2_PARTIAL_MATCH_OBSERVER_UNATTESTED','WHR_G2_NO_SELECTED_OBSERVER_UNATTESTED')
WHR_G2_CHANNEL='NATIVE_CLIENT_CAPTURE_G2'

def _whr_g2_geometry(role, geometry):
    """CSS px; dedicated inner container and painted content relative to it.
    Only geometry numbers are normalized. One layout quantum (1/64 CSS px)
    is a candidate dimension budget, not permission to clip or stretch.
    """
    from fractions import Fraction
    if type(geometry) is not dict or set(geometry)!={'unit','container','content'} or geometry['unit']!='CSS_PX':return False
    cell=geometry['container']; image=geometry['content']
    if type(cell) is not list or len(cell)!=2 or type(image) is not list or len(image)!=4:return False
    # Bounds before conversion reject booleans, nonfinite, enormous ints and strings.
    if any(type(n) not in (int,float) or not 0<=n<=64 for n in cell+image):return False
    cw,ch,x,y,w,h=map(lambda n:Fraction(str(n)),cell+image)
    if min(cw,ch,w,h)<=0:return False
    px=Fraction(role['display_px']);nw,nh=role['natural'];eps=Fraction(1,64)
    ideal=px*nh/nw
    return (abs(cw-px)<=eps and ch<=px+eps and abs(w-px)<=eps
            and abs(h-ideal)<=eps and abs(h-w*nh/nw)<=eps
            and x+w<=cw and y+h<=ch)

def whr_result(what,how,capture):
    """Normalized result comparator. No caller-supplied observer flag can vote
    for independent client visibility. Method is not a visual invariant.
    """
    if type(how) is not dict or how.get('schema')!='ikant-whr-how/1' or how.get('what_sha256')!=_bridge_hash(what):return 'WHR_RESULT_SCOPE_REFUTED'
    if capture is None:return 'WHR_RESULT_NOT_OBSERVED'
    expected_binding={**how['binding'],'what_sha256':_bridge_hash(what),'how_sha256':_bridge_hash(how)}
    if type(capture) is not dict or set(capture)!={'binding','channel','view','layout','images','overflow'} or capture['binding']!=expected_binding or capture['channel'] not in ('NATIVE_CLIENT_CAPTURE',WHR_G2_CHANNEL) or capture['overflow'] is not False:return 'WHR_RESULT_SCOPE_REFUTED'
    if _bridge_hash(capture['view'])!=_bridge_hash(what['view']) or _bridge_hash(capture['layout'])!=_bridge_hash(what['layout']):return 'WHR_RESULT_SEMANTICS_REFUTED'
    expected=[dict(role=r['role'],anchor=r['anchor'],asset_sha256=r['asset_sha256'],natural=r['natural'],geometry=[r['display_px']]*2,loaded=True,visible=True,alt_fallback=False,first=True,inside=True) for r in what['roles'] if how['selected'][r['role']] is not None]
    if capture['channel']==WHR_G2_CHANNEL:
        images=capture['images'];roles=[r for r in what['roles'] if how['selected'][r['role']] is not None]
        if type(images) is not list or len(images)!=len(expected):return 'WHR_RESULT_IMAGES_REFUTED'
        for observed,reference,role in zip(images,expected,roles):
            if type(observed) is not dict or set(observed)!=set(reference) or not _whr_g2_geometry(role,observed['geometry']):return 'WHR_RESULT_IMAGES_REFUTED'
            try:
                if _bridge_hash({k:v for k,v in observed.items() if k!='geometry'})!=_bridge_hash({k:v for k,v in reference.items() if k!='geometry'}):return 'WHR_RESULT_IMAGES_REFUTED'
            except (TypeError,ValueError,OverflowError):return 'WHR_RESULT_IMAGES_REFUTED'
        return WHR_G2_MATCHES[2-len(expected)]
    # Historical square tuple comparison, not a measured content/aspect claim.
    if type(capture['images']) is not list or _bridge_hash(capture['images'])!=_bridge_hash(expected):return 'WHR_RESULT_IMAGES_REFUTED'
    return WHR_MATCHES[2-len(expected)]


def whr_publisher(what,how,*,expected_what_sha256,expected_how_sha256,expected_challenge,assets,reserve,publish):
    """Optional controlled adapter boundary; never an installed native hook."""
    if not callable(reserve) or not callable(publish) or _bridge_hash(what)!=expected_what_sha256 or _bridge_hash(how)!=expected_how_sha256 or how.get('what_sha256')!=expected_what_sha256:raise ValueError('WHR_PUBLISH_BINDING_INVALID')
    if whr_public_identity_only(what):raise ValueError('WHR_PUBLICATION_FENCED')
    originals=[]
    for role in ADAPTIVE_ROLES:
        if how['selected'][role] is not None:
            data=assets.get(role)
            if type(data) is not bytes or not brand.checked(role,data):raise ValueError('WHR_ORIGINAL_INVALID')
            originals.append((role,data))
    exact=json.dumps({'what':what,'how':how},ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
    retired=False;attempts=0
    def submit(draft):
        nonlocal retired,attempts
        if retired:return 'WHR_RETIRED'
        attempts+=1
        if type(draft) is not bytes or draft!=exact:
            if attempts>=2:retired=True
            return 'WHR_DRAFT_MISMATCH'
        retired=True
        if not originals:return 'WHR_DEGRADED_REQUIRED'
        try:receipt=reserve(expected_how_sha256)
        except Exception:return 'WHR_RESERVATION_UNCERTAIN'
        if type(receipt) is not dict or any(receipt.get(k)!=v for k,v in {'status':'WHR_PUBLICATION_RESERVED','frame_id':what['frame_id'],'what_sha256':expected_what_sha256,'how_sha256':expected_how_sha256,'challenge':expected_challenge}.items()):return 'WHR_RESERVATION_REFUSED'
        try:return 'WHR_CALL_RETURNED_NO_CAPTURE' if publish(draft,tuple(originals)) is True else 'WHR_CALL_UNCERTAIN'
        except Exception:return 'WHR_CALL_UNCERTAIN'
    return submit

def whr_review(what,scope,choices,discovery,draft,*,surface,blocked=False,fences=()):
    """Local pre-emission projection check. Caller observations, never grants or pixels."""
    import re
    if type(blocked) is not bool:raise ValueError('MF_BLOCKED_INVALID')
    if type(fences) not in (list,tuple,set) or any(type(x) not in (list,tuple) or len(x)!=2 or not all(type(v) is str for v in x) for x in fences):raise ValueError('MF_FENCES_INVALID')
    fences=tuple(tuple(x) for x in fences)
    how=whr_how(what,scope,choices,surface=surface,blocked=blocked,fences=fences)
    roles=ADAPTIVE_ROLES
    if type(discovery) is not dict or set(discovery)!=set(roles):raise ValueError('DISCOVERY_INCOMPLETE')
    if type(draft) is not list or any(type(v) is not dict for v in draft) or [v.get('role') for v in draft]!=[r for r in roles if how['selected'][r] is not None]:raise ValueError('MF_DRAFT_CARDINALITY_OR_ORDER')
    _,negative=whr_scope(scope,how['binding']);negative.update(fences)
    fenced=blocked or scope['denial_observed'] or not _whr_identity_safe(what)
    results={}
    for r in roles:
        d=discovery[r];selected=how['selected'][r];role=next(x for x in what['roles'] if x['role']==r)
        if type(d) is not dict or set(d)!={'raw','evidence_sha256','disposition'} or type(d['evidence_sha256']) is not str or not re.fullmatch('[0-9a-f]{64}',d['evidence_sha256']):raise ValueError('DISCOVERY_INCOMPLETE')
        raw=d['raw'];offers=[e for e in scope['offers'] if e['role']==r];raws=[e for e in offers if e['method']=='pinned_public_url']
        if raw not in ('OFFERED','SCOPE_MISSING','UNSUPPORTED','PREFLIGHT_UNAVAILABLE','FENCED') or bool(raws)!=(raw=='OFFERED'):raise ValueError('MF_RAW_OFFER_MISMATCH')
        if raw=='FENCED' and not fenced:raise ValueError('MF_FENCE_NOT_OBSERVED')
        if raw=='PREFLIGHT_UNAVAILABLE' and not any(e['role'] in (r,'all') and e['evidence_sha256']==d['evidence_sha256'] for e in scope['refuted']):raise ValueError('MF_PREFLIGHT_NOT_OBSERVED')
        if selected is not None:
            expected='DRAFT_READY';v=next(x for x in draft if x['role']==r)
            if set(v)!={'role','anchor','container_px','asset_sha256','method','handle','markdown','aspect_preserved'} or type(v['container_px']) is not int or v['aspect_preserved'] is not True or (v['anchor'],v['container_px'],v['asset_sha256'],v['method'],v['handle'])!=(role['anchor'],role['display_px'],role['asset_sha256'],selected['method'],selected['handle']):raise ValueError('MF_DRAFT_MISMATCH')
            if selected['method'] in ('pinned_public_url','verified_local_reference'):
                if type(v['markdown']) is not str or not re.fullmatch(r'!\[[^\]\n]+\]\('+re.escape(selected['handle'])+r'\)',v['markdown']):raise ValueError('MF_RAW_MARKUP_MISMATCH' if selected['method']=='pinned_public_url' else 'MF_LOCAL_MARKUP_MISMATCH')
            elif v['markdown'] is not None:raise ValueError('MF_NONRAW_MARKUP')
        else:
            if fenced:expected='DENIED_OR_FENCED'
            elif not scope['rights'][r] or raw=='SCOPE_MISSING' or (raws and not (scope['public_fetch_allowed'] and scope['public_attempt_authorized'])):expected='SCOPE_MISSING'
            elif offers and all((r,e['adapter']) in negative or ('all',e['adapter']) in negative for e in offers):expected='DENIED_OR_FENCED'
            elif offers:expected='NO_ELIGIBLE_METHOD'
            elif raw in ('UNSUPPORTED','PREFLIGHT_UNAVAILABLE'):expected='NO_SUPPORTED_METHOD'
            else:raise ValueError('DISCOVERY_INCOMPLETE')
        if d['disposition']!=expected:raise ValueError('MF_DISPOSITION_MISMATCH')
        results[r]=expected
    return dict(status='DRAFT_REVIEW_SELF_DECLARED',binding=how['binding'],what_sha256=how['what_sha256'],how_sha256=_bridge_hash(how),scope_sha256=_bridge_hash(scope),discovery_sha256=_bridge_hash(discovery),draft_sha256=_bridge_hash(draft),roles=results,native_visibility='NOT_ATTESTED')


def _whr_pc1_review(what,frame,roles):
    """Check actual-draft projection; no native interception or new authority."""
    def need(ok,reason):
        if not ok:raise ValueError(reason)
    need(type(frame) is dict and set(frame)=={'view','layout','open_regions','anchors','mode','blocker','support','outside_regions_blocks'},'MF_FRAME_PROJECTION_MISMATCH')
    need(_bridge_hash(frame['view'])==_bridge_hash(what['view']) and _bridge_hash(frame['layout'])==_bridge_hash(what['layout']),'MF_FRAME_SEMANTICS_MISMATCH')
    need(type(frame['outside_regions_blocks']) is int and frame['outside_regions_blocks']==0,'MF_PC1_OUTSIDE_CONTENT')
    need(frame['anchors']=={'logo':'R0_HEADER','voice':'R2_A_IDENTITY'},'MF_PC1_IDENTITY')
    mode=frame['mode'];compact=mode=='COMPACT'
    need((compact and frame['blocker'] is None) or (mode=='TEXT_FALLBACK' and frame['blocker'] in ('UNSUPPORTED','UNKNOWN')),'MF_PC1_MODE')
    support=list(_RAW_SLOTS[2:])
    need(frame['open_regions']==(list(_RAW_SLOTS[:2]) if compact else list(_RAW_SLOTS)),'MF_PC1_OPEN_REGIONS')
    rows=frame['support']
    need(type(rows) is list and all(type(r) is dict for r in rows) and [r.get('region') for r in rows]==support,'MF_PC1_SUPPORT_ORDER')
    v=what['view'];proof=v.get('PROVA',{});edge=v.get('EDGE',{});nxt=v.get('NEXT',{})
    visible={
        'B':{'phase':v['phase'],'empty_A_service':not bool(v['A'])},
        'PROVA':{'summaries':proof.get('summaries',[]),'link':proof.get('link'),'link_disposition':nxt.get('link_disposition','NONE')},
        'EDGE':{'material':edge.get('material',[]),'role_gaps':{r:d for r,d in roles.items() if d!='DRAFT_READY'},'disclosure':None if compact else 'DISCLOSURE_NOT_ATTESTED'},
        'NEXT':{'gate':nxt.get('gate'),'first_proposal':next(iter(nxt.get('proposals',[])),None),'observed':nxt.get('observed')}}
    controls=set()
    for r in rows:
        k=r['region']
        need(set(r)=={'region','closed','status_rows','nested','wrap','control','visible','body_location','outside_body_blocks'} and r['closed'] is compact and type(r['status_rows']) is int and r['status_rows']==1 and r['nested'] is False and r['wrap'] is True,'MF_PC1_ROW')
        need(r['body_location']==('DISCLOSURE' if compact else 'INLINE') and type(r['outside_body_blocks']) is int and r['outside_body_blocks']==0,'MF_PC1_OUTSIDE_CONTENT')
        need(_bridge_hash(r['visible'])==_bridge_hash(visible[k]),'MF_PC1_VISIBLE')
        c=r['control']
        if compact:
            need(type(c) is dict and set(c)=={'id','target','in_flow','read_only','reversible','effects'} and _bridge_token(c['id']) and c['id'] not in controls and c['target']==k and c['in_flow'] is True and c['read_only'] is True and c['reversible'] is True and c['effects']==[],'MF_PC1_CONTROL')
            controls.add(c['id'])
        else:need(c is None,'MF_PC1_CONTROL')
    return mode


def whr_adopt_review(what,scope,choices,review,*,surface,blocked=False,fences=()):
    """Review the full caller draft projection, not the intended digest alone."""
    if type(review) is not dict or set(review)!={'frame_sha256','frame','discovery','draft'} or review['frame_sha256']!=_bridge_hash(review['frame']):
        raise ValueError('MF_FRAME_PROJECTION_MISMATCH')
    receipt=whr_review(what,scope,choices,review['discovery'],review['draft'],surface=surface,blocked=blocked,fences=fences)
    mode=_whr_pc1_review(what,review['frame'],receipt['roles'])
    return dict(receipt,frame_sha256=review['frame_sha256'],pc1_mode=mode)


if __name__=='__main__':
    import sys
    if sys.argv[1:]!=['--mf-review']:raise SystemExit('usage: host-brand-plan.py --mf-review')
    data=sys.stdin.buffer.read(1048577)
    if len(data)>1048576:raise SystemExit('MF_INPUT_LIMIT')
    try:
        request=json.loads(data)
        if type(request) is not dict or set(request)!={'what','scope','choices','discovery','draft','surface','blocked','fences'}:raise ValueError('MF_INPUT_SHAPE')
        print(json.dumps(whr_review(**request),sort_keys=True,allow_nan=False))
    except (ValueError,TypeError,KeyError,StopIteration,OverflowError) as e:
        print(json.dumps({'status':'MF_REVIEW_REJECTED','reason':str(e) if isinstance(e,ValueError) and str(e).startswith(('MF_','WHR_','DISCOVERY_')) else 'INVALID_INPUT'}))
        raise SystemExit(1)
